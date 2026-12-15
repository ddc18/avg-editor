// Command acceptance 对本地运行的 Go 编辑器服务执行接口层端到端验收。
//
// 设计目标：
//  1. 只依赖正在运行的服务（默认 http://127.0.0.1:8080）与真实 MySQL 数据，按前端真实请求形态调用。
//  2. 可重复执行：运行前快照、结束后还原会被覆盖的作品级文档与 UI 树，并清理临时节点。
//  3. 退出码：全部通过为 0，存在失败为 1，便于接入脚本或 CI。
//
// 覆盖范围：步骤 12（读取链路）、步骤 14/15（UI 写链路）、步骤 16（设置/多语言/收藏）、步骤 17（剧情查找替换与剧本导入导出）。
//
// 注意：脚本会短时改写目标作品的数据并立即还原，运行期间请勿在浏览器同时编辑同一作品。
package main

import (
	"bytes"
	"encoding/json"
	"flag"
	"fmt"
	"io"
	"net/http"
	"net/url"
	"os"
	"strings"
	"time"
)

// envelope 对齐服务端统一响应外壳。
type envelope struct {
	Success bool            `json:"success"` // 业务成功标记
	Data    json.RawMessage `json:"data"`    // 业务负载
	Message int             `json:"message"` // 业务错误码
}

// snapshot 记录运行前需要还原的作品级数据。
type snapshot struct {
	setting   string   // 运行前的设置文档
	settingOK bool     // 设置文档是否成功读取
	i18n      string   // 运行前的多语言文档
	i18nOK    bool     // 多语言文档是否成功读取
	favor     []string // 运行前的常用组件列表
	favorOK   bool     // 常用组件列表是否成功读取
	uiTree    string   // 运行前的 UI 树 JSON
	uiTreeOK  bool     // UI 树是否成功读取
}

// runner 承载一次验收运行的上下文与结果统计。
type runner struct {
	base         string       // 被测服务地址
	game         string       // 验收目标作品 ID
	userID       string       // 透传给 team/login 的用户标识
	client       *http.Client // HTTP 客户端
	pass         int          // 通过计数
	fail         int          // 失败计数
	createdUI    []string     // 本次创建、需要清理的 UI 节点
	createdStory []string     // 本次创建、需要清理的剧情节点
}

func main() {
	base := flag.String("base", envOr("AVG_ACCEPTANCE_BASE_URL", "http://127.0.0.1:8080"), "被测服务地址")
	game := flag.String("game", envOr("AVG_ACCEPTANCE_GAME_ID", "1001"), "验收目标作品 ID")
	flag.Parse()

	r := &runner{
		base:   strings.TrimRight(*base, "/"),
		game:   *game,
		userID: "acceptance-user",
		client: &http.Client{Timeout: 10 * time.Second},
	}

	fmt.Printf("== 接口层验收开始 ==\n目标服务: %s\n目标作品: %s\n\n", r.base, r.game)

	// 先确认目标作品可读，避免对错误目标做破坏性快照与还原。
	if status, env := r.call(http.MethodGet, "/game/getInfo?gameId="+r.game, nil); status != http.StatusOK || !env.Success {
		fmt.Printf("[FATAL] 目标作品不可读 (status=%d, message=%d)，终止验收。\n", status, env.Message)
		os.Exit(1)
	}

	snap := r.takeSnapshot() // 运行前快照，供结束还原

	// 即使场景内部 panic，也保证继续走还原流程。
	func() {
		defer func() {
			if rec := recover(); rec != nil {
				fmt.Printf("[FATAL] 验收过程异常: %v\n", rec)
			}
		}()
		r.runAll()
	}()

	r.restore(snap) // 无论成败都还原现场

	fmt.Printf("\n== 验收结束 ==\n通过: %d  失败: %d\n", r.pass, r.fail)
	if r.fail > 0 {
		os.Exit(1)
	}
}

// runAll 依次执行全部验收场景。
func (r *runner) runAll() {
	fmt.Println("-- 步骤 12：首个可用版本读取链路 --")
	r.step12Read()
	fmt.Println("\n-- 步骤 14/15：UI 写链路 --")
	r.step1415UIWrite()
	fmt.Println("\n-- 步骤 16：设置 / 多语言 / 收藏写链路 --")
	r.step16Documents()
	fmt.Println("\n-- 步骤 17：剧情查找替换与剧本导入导出 --")
	r.step17Story()
}

// step12Read 验收首屏读取链路的关键接口均可读且外壳正确。
func (r *runner) step12Read() {
	status, env := r.call(http.MethodGet, "/game/getInfo?gameId="+r.game, nil)
	infoStr, _ := decodeString(env.Data)
	var info map[string]any
	_ = json.Unmarshal([]byte(infoStr), &info)
	r.check("12.1 game/getInfo 返回可二次解析的作品 JSON", status == 200 && env.Success && info["id"] != nil, infoStr)

	status, env = r.call(http.MethodGet, "/font/queryList", nil)
	fontStr, _ := decodeString(env.Data)
	r.check("12.2 font/queryList 返回 JSON 字符串数组", status == 200 && env.Success && strings.HasPrefix(strings.TrimSpace(fontStr), "["), truncate(fontStr))

	status, env = r.call(http.MethodPost, "/team/login", map[string]any{"gameId": r.game})
	r.check("12.3 team/login 返回身份对象", status == 200 && env.Success, fmt.Sprintf("status=%d message=%d", status, env.Message))

	reads := []struct {
		name string // 用例名
		path string // 请求路径
	}{
		{"12.4 ui/queryList", "/ui/queryList?gameId=" + r.game},
		{"12.5 code/queryList", "/code/queryList?gameId=" + r.game},
		{"12.6 story/queryList", "/story/queryList?gameId=" + r.game},
		{"12.7 setting/query", "/setting/query?gameId=" + r.game},
		{"12.8 i18n/query", "/i18n/query?gameId=" + r.game},
		{"12.9 cheat/query", "/cheat/query?gameId=" + r.game},
		{"12.10 favor/queryList", "/favor/queryList?gameId=" + r.game},
		{"12.11 resource/query", "/resource/query?gameId=" + r.game + "&type=1"},
		{"12.12 commodity/queryList", "/commodity/queryList?gameId=" + r.game},
	}

	for _, item := range reads {
		status, env = r.call(http.MethodGet, item.path, nil)
		r.check(item.name+" 可读", status == 200 && env.Success, fmt.Sprintf("status=%d message=%d", status, env.Message))
	}
}

// step1415UIWrite 验收 UI 节点的创建、复制、写树、表单保存、还原、入口标记与删除。
func (r *runner) step1415UIWrite() {
	// 创建无附加字段的 UI。
	status, env := r.call(http.MethodPost, "/ui/create", map[string]any{"gameId": r.game, "type": 0})
	idA, _ := decodeString(env.Data)
	if idA != "" {
		r.createdUI = append(r.createdUI, idA)
	}
	r.check("14.1 ui/create 返回新节点 ID", status == 200 && env.Success && idA != "", fmt.Sprintf("status=%d id=%q", status, idA))

	// 创建带 data 的对话框。
	status, env = r.call(http.MethodPost, "/ui/create", map[string]any{"gameId": r.game, "type": 5, "data": `{"data":{"x":1}}`})
	idB, _ := decodeString(env.Data)
	if idB != "" {
		r.createdUI = append(r.createdUI, idB)
	}
	r.check("14.2 ui/create 支持带 data 的创建", status == 200 && env.Success && idB != "" && idB != idA, fmt.Sprintf("status=%d id=%q", status, idB))

	// 读取新建默认正文。
	_, env = r.call(http.MethodGet, "/ui/query?id="+idA, nil)
	dataA, _ := decodeString(env.Data)
	r.check("14.3 ui/query 读到新建默认正文 null", strings.TrimSpace(dataA) == "null", dataA)

	// 复制已有 UI。
	status, env = r.call(http.MethodPost, "/ui/copy", map[string]any{"id": idB})
	idC, _ := decodeString(env.Data)
	if idC != "" {
		r.createdUI = append(r.createdUI, idC)
	}
	r.check("14.4 ui/copy 返回独立新 ID", status == 200 && env.Success && idC != "" && idC != idB, fmt.Sprintf("status=%d id=%q", status, idC))

	// 校验副本正文与原件一致。
	_, envB := r.call(http.MethodGet, "/ui/query?id="+idB, nil)
	_, envC := r.call(http.MethodGet, "/ui/query?id="+idC, nil)
	dataB, _ := decodeString(envB.Data)
	dataC, _ := decodeString(envC.Data)
	r.check("14.5 复制副本正文与原件一致", dataB != "" && dataB == dataC, fmt.Sprintf("origin=%s copy=%s", truncate(dataB), truncate(dataC)))

	// 写入包含三个新节点的 UI 树。
	tree := fmt.Sprintf(
		`[{"key":"0-0","title":"验收分组","children":[{"key":%q,"title":"A"},{"key":%q,"title":"B"},{"key":%q,"title":"C"}]}]`,
		idA, idB, idC,
	)
	status, env = r.call(http.MethodPost, "/ui/editList", map[string]any{"gameId": r.game, "data": tree})
	readTree := r.fetchString("/ui/queryList?gameId=" + r.game)
	r.check("14.6 ui/editList 写树后可读回三个新节点", status == 200 && env.Success &&
		strings.Contains(readTree, idA) && strings.Contains(readTree, idB) && strings.Contains(readTree, idC), truncate(readTree))

	// 保存 UI 表单并回读。
	form := `{"data":{"bgImg":{"x":1,"y":2}}}`
	status, env = r.call(http.MethodPost, "/ui/edit", map[string]any{"id": idA, "data": form, "type": 2, "uiType": "ui_cover"})
	_, envSaved := r.call(http.MethodGet, "/ui/query?id="+idA, nil)
	savedA, _ := decodeString(envSaved.Data)
	r.check("15.1 ui/edit 保存后回读含 uiType", status == 200 && env.Success && strings.Contains(savedA, `"uiType":"ui_cover"`), savedA)

	// 还原默认模板。
	status, env = r.call(http.MethodPost, "/ui/recover", map[string]any{"id": idA})
	recoverData, _ := decodeString(env.Data)
	r.check("15.2 ui/recover 按 uiType 返回封面模板", status == 200 && env.Success && strings.Contains(recoverData, "bgImg") && strings.TrimSpace(recoverData) != "null", truncate(recoverData))

	// 设置商城入口并校验树上标记落在目标节点。
	status, env = r.call(http.MethodPost, "/ui/setMallEntrance", map[string]any{"id": idB})
	treeMall := r.fetchString("/ui/queryList?gameId=" + r.game)
	mallOnB, _ := findNodeFlag(treeMall, idB, "isHostMall")
	r.check("15.3 ui/setMallEntrance 在目标节点写入 isHostMall", status == 200 && env.Success && mallOnB && strings.Count(treeMall, `"isHostMall"`) == 1, truncate(treeMall))

	// 设置封面入口。
	status, env = r.call(http.MethodPost, "/game/selectEnterType", map[string]any{"gameId": r.game, "enterType": 1, "enterId": idC})
	treeCover := r.fetchString("/ui/queryList?gameId=" + r.game)
	coverOnC, _ := findNodeFlag(treeCover, idC, "isCover")
	r.check("15.4 game/selectEnterType 在目标节点写入 isCover", status == 200 && env.Success && coverOnC && strings.Count(treeCover, `"isCover"`) == 1, truncate(treeCover))

	// 取消封面入口。
	status, env = r.call(http.MethodPost, "/game/selectEnterType", map[string]any{"gameId": r.game, "enterType": 0})
	treeCleared := r.fetchString("/ui/queryList?gameId=" + r.game)
	r.check("15.5 selectEnterType=0 清空全部封面标记", status == 200 && env.Success && strings.Count(treeCleared, `"isCover"`) == 0, truncate(treeCleared))

	// 删除 UI 节点正文。
	status, env = r.call(http.MethodDelete, "/ui/del?id="+url.QueryEscape(idC), nil)
	_, envDel := r.call(http.MethodGet, "/ui/query?id="+idC, nil)
	afterDel, _ := decodeString(envDel.Data)
	r.check("14.7 ui/del 删除后回读为空", status == 200 && env.Success && strings.TrimSpace(afterDel) == "null", afterDel)
}

// step16Documents 验收设置、多语言与常用组件的写链路。
func (r *runner) step16Documents() {
	// 设置文档往返。
	newSetting := `{"data":{"option":{"show_name":false}},"acceptanceKey":"step16"}`
	status, env := r.call(http.MethodPost, "/setting/edit", map[string]any{"gameId": r.game, "data": newSetting})
	readSetting := r.fetchString("/setting/query?gameId=" + r.game)
	r.check("16.1 setting/edit 保存后回读一致", status == 200 && env.Success && readSetting == newSetting, fmt.Sprintf("got=%s", truncate(readSetting)))

	// 多语言文档往返（含多语言与空译文样本）。
	newI18n := `[{"key":"acc-i18n","id":"acc","zh-CN":"验收","zh-TW":"驗收","en-US":"accept","ja-JP":"","ko-KR":""}]`
	status, env = r.call(http.MethodPost, "/i18n/edit", map[string]any{"gameId": r.game, "data": newI18n})
	readI18n := r.fetchString("/i18n/query?gameId=" + r.game)
	r.check("16.2 i18n/edit 保存后回读一致", status == 200 && env.Success && readI18n == newI18n, fmt.Sprintf("got=%s", truncate(readI18n)))

	// 常用组件：重复添加应幂等。
	favorName := fmt.Sprintf("__accept_favor_%d__", time.Now().UnixNano())
	status, env = r.call(http.MethodPost, "/favor/add", map[string]any{"gameId": r.game, "name": favorName})
	addOK := status == 200 && env.Success
	r.call(http.MethodPost, "/favor/add", map[string]any{"gameId": r.game, "name": favorName}) // 再次添加，验证幂等
	favors := r.fetchStrings("/favor/queryList?gameId=" + r.game)
	r.check("16.3 favor/add 幂等，重复添加只保留一项", addOK && countOf(favors, favorName) == 1, strings.Join(favors, ","))

	// 常用组件：删除后不再包含。
	status, env = r.call(http.MethodDelete, "/favor/del?gameId="+r.game+"&name="+url.QueryEscape(favorName), nil)
	favorsAfter := r.fetchStrings("/favor/queryList?gameId=" + r.game)
	r.check("16.4 favor/del 后列表不再包含该项", status == 200 && env.Success && countOf(favorsAfter, favorName) == 0, strings.Join(favorsAfter, ","))
}

// step17Story 验收剧情查找、替换、批量读取与字数沿用语义。
func (r *runner) step17Story() {
	kw := fmt.Sprintf("__ACC_%d__", time.Now().UnixNano()) // 唯一关键词，避免命中既有剧情
	kw2 := kw + "_R1"
	kw3 := kw + "_R2"

	// 创建并保存两段新剧情，一段带标签与 emoji。
	idSA := r.createStoryNode()
	idSB := r.createStoryNode()
	if idSA == "" || idSB == "" {
		return
	}
	contentA := "// 验收剧情 A\nshowDialog(\"" + kw + "\")\n// 标签 <color=#fff>" + kw + "</color> 😀"
	contentB := "// 验收剧情 B\nshowDialog(\"" + kw + "\")"
	r.call(http.MethodPost, "/story/edit", map[string]any{"id": idSA, "data": contentA, "total": 101})
	r.call(http.MethodPost, "/story/edit", map[string]any{"id": idSB, "data": contentB, "total": 202})

	// 批量读取（剧本导出消费的接口）。
	batch := r.fetchStoryMap()
	r.check("17.1 story/batchQuery 返回新剧情正文", batch[idSA] == contentA && batch[idSB] == contentB, fmt.Sprintf("A=%s B=%s", truncate(batch[idSA]), truncate(batch[idSB])))

	// 查找命中。
	status, env := r.call(http.MethodGet, "/edit/findAll?gameId="+r.game+"&source="+url.QueryEscape(kw), nil)
	matched, _ := decodeStringSlice(env.Data)
	hit := map[string]bool{}
	for _, item := range matched {
		hit[item] = true
	}
	r.check("17.2 edit/findAll 命中两段新剧情", status == 200 && env.Success && hit[idSA] && hit[idSB], strings.Join(matched, ","))

	// 空关键词应返回空数组。
	_, env = r.call(http.MethodGet, "/edit/findAll?gameId="+r.game, nil)
	matchedEmpty, _ := decodeStringSlice(env.Data)
	r.check("17.3 edit/findAll 空关键词返回空数组", len(matchedEmpty) == 0, strings.Join(matchedEmpty, ","))

	// 整部作品替换。
	status, env = r.call(http.MethodPost, "/edit/replaceAll", map[string]any{"gameId": r.game, "source": kw, "target": kw2})
	batchAfterAll := r.fetchStoryMap()
	replacedAll := strings.Contains(batchAfterAll[idSA], kw2) && strings.Contains(batchAfterAll[idSB], kw2)
	r.check("17.4 edit/replaceAll 整部作品替换新剧情", status == 200 && env.Success && replacedAll, fmt.Sprintf("A=%s B=%s", truncate(batchAfterAll[idSA]), truncate(batchAfterAll[idSB])))

	// 多字节内容未被破坏。
	r.check("17.5 替换后保留多字节样本（emoji）", strings.Contains(batchAfterAll[idSA], "😀"), truncate(batchAfterAll[idSA]))

	// 字数沿用。
	words := r.fetchStoryWords()
	r.check("17.6 替换后沿用原字数", words[idSA] == 101 && words[idSB] == 202, fmt.Sprintf("A=%d B=%d", words[idSA], words[idSB]))

	// 按 ids 子集替换。
	status, env = r.call(http.MethodPost, "/edit/replaceAll", map[string]any{"gameId": r.game, "source": kw2, "target": kw3, "ids": idSA})
	batchAfterSub := r.fetchStoryMap()
	subsetOK := strings.Contains(batchAfterSub[idSA], kw3) && strings.Contains(batchAfterSub[idSB], kw2) && !strings.Contains(batchAfterSub[idSB], kw3)
	r.check("17.7 edit/replaceAll 按 ids 仅替换子集", status == 200 && env.Success && subsetOK, fmt.Sprintf("A=%s B=%s", truncate(batchAfterSub[idSA]), truncate(batchAfterSub[idSB])))
}

// createStoryNode 创建一个剧情节点并登记清理。
func (r *runner) createStoryNode() string {
	status, env := r.call(http.MethodPost, "/story/create", map[string]any{"gameId": r.game})
	id, _ := decodeString(env.Data)
	if status != 200 || !env.Success || id == "" {
		r.check("17.0 story/create 返回新 ID", false, fmt.Sprintf("status=%d message=%d", status, env.Message))
		return ""
	}
	r.createdStory = append(r.createdStory, id)
	return id
}

// takeSnapshot 读取运行前需要还原的作品级数据。
func (r *runner) takeSnapshot() snapshot {
	var snap snapshot

	snap.setting = r.fetchString("/setting/query?gameId=" + r.game)
	snap.settingOK = true // 缺失文档会返回空串，同样需要还原

	snap.i18n = r.fetchString("/i18n/query?gameId=" + r.game)
	snap.i18nOK = true

	if status, env := r.call(http.MethodGet, "/favor/queryList?gameId="+r.game, nil); status == 200 && env.Success {
		snap.favor, snap.favorOK = decodeStringSlice(env.Data)
	}

	if status, env := r.call(http.MethodGet, "/ui/queryList?gameId="+r.game, nil); status == 200 && env.Success {
		snap.uiTree, snap.uiTreeOK = decodeString(env.Data)
	}

	return snap
}

// restore 还原快照并清理本次创建的临时节点。
func (r *runner) restore(snap snapshot) {
	fmt.Println("\n-- 还原现场 --")

	if snap.uiTreeOK {
		if status, _ := r.call(http.MethodPost, "/ui/editList", map[string]any{"gameId": r.game, "data": snap.uiTree}); status == 200 {
			fmt.Println("[clean] 已还原 UI 树")
		} else {
			fmt.Println("[clean][WARN] UI 树还原失败，请手工检查")
		}
	}

	for _, id := range r.createdUI {
		r.call(http.MethodDelete, "/ui/del?id="+url.QueryEscape(id), nil)
	}
	for _, id := range r.createdStory {
		r.call(http.MethodDelete, "/story/del?id="+url.QueryEscape(id), nil)
	}
	if total := len(r.createdUI) + len(r.createdStory); total > 0 {
		fmt.Printf("[clean] 已删除临时节点 %d 个\n", total)
	}

	if snap.settingOK {
		r.call(http.MethodPost, "/setting/edit", map[string]any{"gameId": r.game, "data": snap.setting})
	}
	if snap.i18nOK {
		r.call(http.MethodPost, "/i18n/edit", map[string]any{"gameId": r.game, "data": snap.i18n})
	}
	fmt.Println("[clean] 已还原设置 / 多语言文档")

	if snap.favorOK {
		current := r.fetchStrings("/favor/queryList?gameId=" + r.game)
		for _, name := range current {
			if !contains(snap.favor, name) {
				r.call(http.MethodDelete, "/favor/del?gameId="+r.game+"&name="+url.QueryEscape(name), nil)
			}
		}
		for _, name := range snap.favor {
			if !contains(current, name) {
				r.call(http.MethodPost, "/favor/add", map[string]any{"gameId": r.game, "name": name})
			}
		}
		fmt.Println("[clean] 已还原常用组件列表")
	}
}

// call 发送请求并返回 HTTP 状态码与统一响应外壳。
func (r *runner) call(method string, path string, body any) (int, envelope) {
	var reader io.Reader
	if body != nil {
		raw, err := json.Marshal(body)
		if err != nil {
			fmt.Fprintf(os.Stderr, "marshal body failed: %v\n", err)
			return 0, envelope{}
		}
		reader = bytes.NewReader(raw)
	}

	req, err := http.NewRequest(method, r.base+path, reader)
	if err != nil {
		fmt.Fprintf(os.Stderr, "build request failed: %v\n", err)
		return 0, envelope{}
	}
	if body != nil {
		req.Header.Set("Content-Type", "application/json")
	}
	req.Header.Set("userid", r.userID)

	resp, err := r.client.Do(req)
	if err != nil {
		fmt.Fprintf(os.Stderr, "request %s %s failed: %v\n", method, path, err)
		return 0, envelope{}
	}
	defer resp.Body.Close()

	raw, _ := io.ReadAll(resp.Body)
	var env envelope
	_ = json.Unmarshal(raw, &env) // 非 JSON 响应（如 400 文本）会解析为零值，交由上层判定
	return resp.StatusCode, env
}

// check 记录并打印一条验收结果。
func (r *runner) check(name string, ok bool, detail string) {
	if ok {
		r.pass++
		fmt.Printf("[PASS] %s\n", name)
		return
	}
	r.fail++
	if detail != "" {
		fmt.Printf("[FAIL] %s  -> %s\n", name, truncate(detail))
		return
	}
	fmt.Printf("[FAIL] %s\n", name)
}

// fetchString 读取返回 JSON 字符串的接口。
func (r *runner) fetchString(path string) string {
	_, env := r.call(http.MethodGet, path, nil)
	value, _ := decodeString(env.Data)
	return value
}

// fetchStrings 读取返回字符串数组的接口。
func (r *runner) fetchStrings(path string) []string {
	_, env := r.call(http.MethodGet, path, nil)
	value, _ := decodeStringSlice(env.Data)
	return value
}

// fetchStoryMap 读取剧情正文映射。
func (r *runner) fetchStoryMap() map[string]string {
	_, env := r.call(http.MethodGet, "/story/batchQuery?gameId="+r.game, nil)
	value, _ := decodeStringMap(env.Data)
	return value
}

// fetchStoryWords 读取剧情字数字典。
func (r *runner) fetchStoryWords() map[string]int {
	_, env := r.call(http.MethodGet, "/story/words?gameId="+r.game, nil)
	value := map[string]int{}
	_ = json.Unmarshal(env.Data, &value)
	return value
}

// decodeString 尝试把 data 解析为字符串。
func decodeString(raw json.RawMessage) (string, bool) {
	if len(raw) == 0 {
		return "", false
	}
	var value string
	if err := json.Unmarshal(raw, &value); err != nil {
		return "", false
	}
	return value, true
}

// decodeStringSlice 尝试把 data 解析为字符串数组。
func decodeStringSlice(raw json.RawMessage) ([]string, bool) {
	if len(raw) == 0 {
		return nil, false
	}
	var value []string
	if err := json.Unmarshal(raw, &value); err != nil {
		return nil, false
	}
	return value, true
}

// decodeStringMap 尝试把 data 解析为字符串映射。
func decodeStringMap(raw json.RawMessage) (map[string]string, bool) {
	if len(raw) == 0 {
		return nil, false
	}
	var value map[string]string
	if err := json.Unmarshal(raw, &value); err != nil {
		return nil, false
	}
	return value, true
}

// findNodeFlag 在 UI 树 JSON 文本中查找指定 key 的节点并返回标记值。
func findNodeFlag(treeJSON string, nodeKey string, flagKey string) (bool, bool) {
	var tree any
	if err := json.Unmarshal([]byte(treeJSON), &tree); err != nil {
		return false, false
	}
	return searchFlag(tree, nodeKey, flagKey)
}

// searchFlag 递归在树中查找目标节点上的标记。
func searchFlag(node any, nodeKey string, flagKey string) (bool, bool) {
	switch typed := node.(type) {
	case []any:
		for _, child := range typed {
			if value, ok := searchFlag(child, nodeKey, flagKey); ok {
				return value, true
			}
		}
	case map[string]any:
		if key, ok := typed["key"].(string); ok && key == nodeKey {
			value, _ := typed[flagKey].(bool)
			return value, true
		}
		if children, ok := typed["children"]; ok {
			return searchFlag(children, nodeKey, flagKey)
		}
	}
	return false, false
}

// countOf 统计字符串在切片中出现的次数。
func countOf(items []string, target string) int {
	count := 0
	for _, item := range items {
		if item == target {
			count++
		}
	}
	return count
}

// contains 判断切片是否包含目标字符串。
func contains(items []string, target string) bool {
	return countOf(items, target) > 0
}

// truncate 截断过长文本，保持报告可读。
func truncate(value string) string {
	const limit = 160
	if len(value) <= limit {
		return value
	}
	return value[:limit] + "...(truncated)"
}

// envOr 优先读取环境变量，缺失时回退默认值。
func envOr(key string, fallback string) string {
	if value := strings.TrimSpace(os.Getenv(key)); value != "" {
		return value
	}
	return fallback
}
