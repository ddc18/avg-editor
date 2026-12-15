package httpapi

import (
	"context"
	"encoding/json"
	"strings"

	"avg-editor-html/server/internal/storage"
)

const (
	defaultUICoverPayload  = `{"data":{"bgImg":{"height":720,"width":1280,"name":"","url":"","id":"","x":0,"y":0,"h":720,"w":1280},"startBtn":{"nHeight":20,"nWidth":113,"h":20,"w":113,"nId":"","nName":"","nUrl":"","aHeight":0,"aWidth":0,"aName":"","aId":"","aUrl":"","hHeight":0,"hWidth":0,"hId":"","hName":"","hUrl":"","x":-474,"y":149},"loadBtn":{"nHeight":20,"nWidth":113,"h":20,"w":113,"nId":"","nName":"","nUrl":"","aHeight":0,"aWidth":0,"aName":"","aId":"","aUrl":"","hHeight":0,"hWidth":0,"hId":"","hName":"","hUrl":"","x":-475,"y":201},"optionBtn":{"nHeight":20,"nWidth":113,"h":20,"w":113,"nId":"","nName":"","nUrl":"","aHeight":0,"aWidth":0,"aName":"","aId":"","aUrl":"","hHeight":0,"hWidth":0,"hId":"","hName":"","hUrl":"","x":-475,"y":255},"music":{"url":"","id":"","name":"","loop":true,"volume":80,"disable":false}}}`
	defaultUIMenuPayload   = `{"data":{"bgImg":{"height":720,"width":1280,"name":"","url":"","id":"","x":0,"y":0,"w":1280,"h":720},"saveBtn":{"x":-500,"nHeight":30,"nWidth":100,"w":100,"h":30,"nId":"","nName":"","nUrl":"","aHeight":0,"aWidth":0,"aName":"","aId":"","aUrl":"","hHeight":0,"hWidth":0,"hId":"","hName":"","hUrl":"","y":-70},"loadBtn":{"x":-500,"nHeight":30,"nWidth":100,"w":100,"h":30,"nId":"","nName":"","nUrl":"","aHeight":0,"aWidth":0,"aName":"","aId":"","aUrl":"","hHeight":0,"hWidth":0,"hId":"","hName":"","hUrl":"","y":-14},"autoBtn":{"x":-500,"nHeight":30,"nWidth":100,"w":100,"h":30,"nId":"","nName":"","nUrl":"","aHeight":0,"aWidth":0,"aName":"","aId":"","aUrl":"","hHeight":0,"hWidth":0,"hId":"","hName":"","hUrl":"","y":50},"reviewBtn":{"x":-500,"nHeight":30,"nWidth":100,"w":100,"h":30,"nId":"","nName":"","nUrl":"","aHeight":0,"aWidth":0,"aName":"","aId":"","aUrl":"","hHeight":0,"hWidth":0,"hId":"","hName":"","hUrl":"","y":108},"optionBtn":{"x":-500,"nHeight":30,"nWidth":100,"w":100,"h":30,"nId":"","nName":"","nUrl":"","aHeight":0,"aWidth":0,"aName":"","aId":"","aUrl":"","hHeight":0,"hWidth":0,"hId":"","hName":"","hUrl":"","y":171},"exitBtn":{"x":-500,"nHeight":30,"nWidth":100,"w":100,"h":30,"nId":"","nName":"","nUrl":"","aHeight":0,"aWidth":0,"aName":"","aId":"","aUrl":"","hHeight":0,"hWidth":0,"hId":"","hName":"","hUrl":"","y":231},"closeBtn":{"x":547,"nHeight":48,"nWidth":48,"w":48,"h":48,"nId":"","nName":"","nUrl":"","aHeight":0,"aWidth":0,"aName":"","aId":"","aUrl":"","hHeight":0,"hWidth":0,"hId":"","hName":"","hUrl":"","y":-289}}}`
	defaultUISetupPayload  = `{"data":{"bgImg":{"height":720,"width":1280,"name":"","url":"","id":"","x":0,"y":0,"w":1280,"h":720},"talkSilder":{"nBtnHeight":32,"nBtnWidth":32,"nBtnName":"","nBtnId":"","nBtnUrl":"","aBtnHeight":21,"aBtnWidth":113,"aBtnName":"","aBtnId":"","aBtnUrl":"","sliderFrontHeight":21,"sliderFrontWidth":411,"sliderFrontName":"","sliderFrontId":"","sliderFrontUrl":"","sliderBackHeight":21,"sliderBackWidth":500,"sliderBackId":"","sliderBackName":"","sliderBackUrl":"","hBtnHeight":0,"hBtnId":"","hBtnName":"","hBtnUrl":"","hBtnWidth":0,"x":76,"y":-131},"autoSilder":{"nBtnHeight":32,"nBtnWidth":32,"nBtnName":"","nBtnId":"","nBtnUrl":"","aBtnHeight":21,"aBtnWidth":113,"aBtnName":"","aBtnId":"","aBtnUrl":"","sliderFrontHeight":21,"sliderFrontWidth":411,"sliderFrontName":"","sliderFrontId":"","sliderFrontUrl":"","sliderBackHeight":21,"sliderBackWidth":500,"sliderBackId":"","sliderBackName":"","sliderBackUrl":"","hBtnHeight":0,"hBtnId":"","hBtnName":"","hBtnUrl":"","hBtnWidth":0,"x":32,"y":-42},"musicSilder":{"nBtnHeight":32,"nBtnWidth":32,"nBtnName":"","nBtnId":"","nBtnUrl":"","aBtnHeight":21,"aBtnWidth":113,"aBtnName":"","aBtnId":"","aBtnUrl":"","sliderFrontHeight":21,"sliderFrontWidth":411,"sliderFrontName":"","sliderFrontId":"","sliderFrontUrl":"","sliderBackHeight":21,"sliderBackWidth":500,"sliderBackId":"","sliderBackName":"","sliderBackUrl":"","hBtnHeight":0,"hBtnId":"","hBtnName":"","hBtnUrl":"","hBtnWidth":0,"x":85,"y":82},"soundSlider":{"nBtnHeight":32,"nBtnWidth":32,"nBtnName":"","nBtnId":"","nBtnUrl":"","aBtnHeight":21,"aBtnWidth":113,"aBtnName":"","aBtnId":"","aBtnUrl":"","sliderFrontHeight":21,"sliderFrontWidth":411,"sliderFrontName":"","sliderFrontId":"","sliderFrontUrl":"","sliderBackHeight":21,"sliderBackWidth":500,"sliderBackId":"","sliderBackName":"","sliderBackUrl":"","hBtnHeight":0,"hBtnId":"","hBtnName":"","hBtnUrl":"","hBtnWidth":0,"x":88,"y":173},"closeBtn":{"x":547,"y":-289,"nHeight":48,"nWidth":48,"w":48,"h":48,"nId":"","nName":"","nUrl":"","aHeight":0,"aWidth":0,"aId":"","aName":"","aUrl":"","hHeight":0,"hId":"","hName":"","hUrl":"","hWidth":0}}}`
	defaultUIReviewPayload = `{"data":{"bgImg":{"height":720,"width":1280,"name":"","url":"","id":"","x":0,"y":0,"h":720,"w":1280},"closeBtn":{"x":547,"y":-289,"nHeight":48,"nWidth":48,"w":48,"h":48,"nId":"","nName":"","nUrl":"","aHeight":0,"aWidth":0,"aId":"","aName":"","aUrl":"","hHeight":0,"hWidth":0,"hId":"","hName":"","hUrl":""},"textarea":{"lineHeight":1.5,"x":0,"y":0,"color":"rgb(0, 0, 0)","w":830,"h":370,"bold":false,"italic":false,"fontSize":22,"fontFamily":"AlibabaPuHuiTi"}}}`
	defaultUIRecordPayload = `{"data":{"saveImg":{"height":80,"id":"","name":"","url":"","width":80,"x":0,"y":0,"w":80,"h":80},"bgImg":{"height":720,"width":1280,"name":"","url":"","id":"","x":0,"y":0,"h":720,"w":1280},"bgConditionImgs":[],"saveBg":{"nId":"","nName":"","nUrl":"","aHeight":0,"aId":"","aName":"","aUrl":"","aWidth":0,"x":0,"y":0,"hHeight":0,"hWidth":0,"hId":"","hName":"","hUrl":"","nHeight":215,"nWidth":500,"w":215,"h":500},"record":{"type":5,"count":4,"x":0,"y":0,"w":1180,"h":620},"freePosList":[],"close":{"nId":"","nName":"","nUrl":"","aHeight":0,"aId":"","aName":"","aUrl":"","aWidth":0,"x":547,"y":-289,"hHeight":0,"hWidth":0,"hId":"","hName":"","hUrl":"","nHeight":48,"nWidth":48,"h":48,"w":48},"closeConditionImgs":[],"chanpter":{"w":0,"x":0,"y":0,"color":"rgb(0, 0, 0)","bold":false,"italic":false,"fontSize":24,"fontFamily":"AlibabaPuHuiTi"},"time":{"w":0,"x":0,"y":0,"color":"rgb(0, 0, 0)","bold":false,"italic":false,"fontSize":16,"fontFamily":"AlibabaPuHuiTi","w1":0,"x1":0,"y1":0},"pageImgN":{"id":"","name":"","size":0,"time":0,"url":"","width":0,"height":0},"pageImgP":{"id":"","name":"","size":0,"time":0,"url":"","width":0,"height":0},"pageImgH":{"id":"","name":"","size":0,"time":0,"url":"","width":0,"height":0},"pageText":{"color":"rgb(255, 255, 255)","bold":false,"italic":false,"fontSize":28,"fontFamily":"AlibabaPuHuiTi","x":0,"y":0,"num":5}}}`
)

type uiStoredPayload struct {
	UIType string `json:"uiType"` // 保存时附带的 UI 模板类型
}

// normalizeUISavePayload 把 uiType 和 type 合并回 UI JSON 顶层，便于后续 recover 识别模板。
func normalizeUISavePayload(data string, uiMode int, uiType string) string {
	trimmedType := strings.TrimSpace(uiType) // 去掉前端偶发携带的空白字符
	if trimmedType == "" && uiMode == 0 {
		return data
	}

	payload := make(map[string]any) // UI 详情顶层对象
	if err := json.Unmarshal([]byte(data), &payload); err != nil {
		return data // 保持最小改动，无法解析时原样存储
	}

	if trimmedType != "" {
		payload["uiType"] = trimmedType // 保存模板类型，供 recover 生成默认表单
	}
	if uiMode != 0 {
		payload["type"] = uiMode // 保留前端当前使用的模式字段
	}

	encoded, err := json.Marshal(payload) // 重新编码为前端现有消费的 JSON 字符串
	if err != nil {
		return data
	}

	return string(encoded)
}

// recoverUIContent 返回指定 UI 节点的默认模板 JSON。
func recoverUIContent(nodeID string, data string) string {
	uiType := inferUIType(nodeID, data) // 优先使用保存时的 uiType，缺失时再回退到节点 ID 推断
	switch uiType {
	case "ui_cover":
		return defaultUICoverPayload
	case "ui_menu":
		return defaultUIMenuPayload
	case "ui_setup":
		return defaultUISetupPayload
	case "ui_review":
		return defaultUIReviewPayload
	case "ui_record":
		return defaultUIRecordPayload
	default:
		if strings.TrimSpace(data) == "" {
			return "null"
		}
		return data // 不识别的类型先返回当前内容，避免 recover 直接写坏数据
	}
}

// inferUIType 根据保存内容或节点 ID 推断当前 UI 模板类型。
func inferUIType(nodeID string, data string) string {
	var payload uiStoredPayload // 只解析当前 recover 真正需要的 uiType 字段
	if err := json.Unmarshal([]byte(data), &payload); err == nil && strings.TrimSpace(payload.UIType) != "" {
		return strings.TrimSpace(payload.UIType)
	}

	lowerNodeID := strings.ToLower(strings.TrimSpace(nodeID)) // 兼容旧种子数据未保存 uiType 的情况
	switch {
	case strings.Contains(lowerNodeID, "cover"):
		return "ui_cover"
	case strings.Contains(lowerNodeID, "menu"):
		return "ui_menu"
	case strings.Contains(lowerNodeID, "setup"):
		return "ui_setup"
	case strings.Contains(lowerNodeID, "review"):
		return "ui_review"
	case strings.Contains(lowerNodeID, "record"):
		return "ui_record"
	default:
		return ""
	}
}

// updateUITreeFlag 更新 UI 树上的单个入口标记，并保证同类标记只保留一个。
func (s *Server) updateUITreeFlag(ctx context.Context, gameID string, flagKey string, targetID string) error {
	treeData, err := s.store.GetTreeDocument(ctx, gameID, storage.TreeKindUI)
	if err != nil {
		return err
	}

	updatedTree, err := markUITreeFlag(treeData, flagKey, targetID)
	if err != nil {
		return err
	}

	return s.store.SaveTreeDocument(ctx, gameID, storage.TreeKindUI, updatedTree)
}

// markUITreeFlag 在整棵 UI 树上清空旧标记，并给目标节点写入新标记。
func markUITreeFlag(treeData string, flagKey string, targetID string) (string, error) {
	var tree any // UI 树 JSON 的根节点，通常是数组
	if trimmed := strings.TrimSpace(treeData); trimmed == "" || trimmed == "null" {
		tree = []any{} // 空树时仍返回一个可回写的数组结构
	} else if err := json.Unmarshal([]byte(treeData), &tree); err != nil {
		return "", err
	}

	visitUITreeNode(tree, flagKey, targetID)

	encoded, err := json.Marshal(tree) // 保持现有树结构，仅修改入口标记字段
	if err != nil {
		return "", err
	}

	return string(encoded), nil
}

// visitUITreeNode 递归遍历 UI 树节点并更新目标标记。
func visitUITreeNode(node any, flagKey string, targetID string) {
	switch typed := node.(type) {
	case []any:
		for _, child := range typed {
			visitUITreeNode(child, flagKey, targetID)
		}
	case map[string]any:
		delete(typed, flagKey) // 每次更新前先清掉旧标记，保证树上只有一个入口节点
		if key, ok := typed["key"].(string); ok && targetID != "" && key == targetID {
			typed[flagKey] = true // 命中目标节点后重新打上入口标记
		}
		if children, ok := typed["children"]; ok {
			visitUITreeNode(children, flagKey, targetID)
		}
	}
}
