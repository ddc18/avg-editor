import { Modal, message } from 'antd';
import { isBrowser } from '@/app/context/languageContext';
import { v4 as uuidv4 } from 'uuid';
import type { CountArr, EventItem, CssStyleData, ConditionChildrenData, TabData, BranchData, ElseItemData, ResourceInfo, WhileData, ConditionData, FunctionData, OpenDialogData, AddPartVarData, ImgSelectProps } from '@/types/modalType';
import { generate } from 'astring';
import { operatorOptions } from '@/common/config';
import { 
  EditorState,
  Modifier,
  SelectionState,
} from 'draft-js';
import { parse } from 'acorn';
import { LibCodeStart, LibCodeEnd} from '@/common/JSCodeLibs';
import { RootState, store } from '@/lib/store';
import { fetchResourceInfo, fetchUidiogiaInfo } from '@/lib/features/resource/reducers';
import { DialogForm } from '@/types/uiFormType';
import { FunOperationDefaultData, OpenDialogDefaultData } from './defaultData';
import { languageText as text } from '@/app/context/languageContext';
import _, { merge } from 'lodash';
import {
  codelineNum,
  arrTypeArr,
  varTypeArr,
  systemTypeArr,
  renderComponents,
  layerComponents,
  previewActionComponents,
  noCheckNameArr,
} from './variable';
import * as cheerio from 'cheerio';

const myClone = (obj: any) => {
  return JSON.parse(JSON.stringify(obj));
}

const isMacOS = () => {
  return /Macintosh|MacIntel|MacPPC|Mac68K/.test(navigator.userAgent);
}

// 命名叠加
const insertUniqueName = (arr: string[], baseName: string) => {
  let index = 1;
  let newName = baseName + index;

  while (arr.includes(newName)) {
    index++;
    newName = baseName + index;
  }
  return newName;
};

// 判断注释是否在指定范围内的辅助函数
function isCommentWithinRange(commentLoc: any, rangeLoc: any) {
  if (!rangeLoc) return false;
  const start = rangeLoc.start;
  const end = rangeLoc.end;
  // 检查注释是否完全在范围内
  return (
    (commentLoc.start.line > start.line) &&
    (commentLoc.end.line < end.line)
  );
}

// 判断是否包含元素
function contains<T>(array: T[], target: T, flag?: number): boolean {
  return array.some((item) => {
    if (typeof item === "object" && typeof target === "object") {
      const thatTarget = target as EventItem;
      return JSON.stringify(item) === JSON.stringify(flag ? {...thatTarget, key: thatTarget.key + '_'} : thatTarget);
    }
    return item === target;
  });
}

function isMyTypeComponent<T>(array: T[]): boolean {
  return array.some((childItem) => childItem && typeof childItem === 'object' && !('myType' in childItem))
}

function filterTopLevelContainedElements(arr: any[]): any[] {
  const containedKeys = new Set<string>();

  // 递归收集所有子层级的 key
  function collectKeys(item: any): void {
    if (item.key) {
      containedKeys.add(item.key);
    }
    if (item.ifBranch?.children) {
      item.ifBranch.children.forEach(collectKeys);
    }
    if(item.elseBranch?.children) {
      item.elseBranch.children.forEach(collectKeys);
    }
    if(item.elIfBranch && item.elIfBranch.length > 0) {
      item.elIfBranch.forEach((childItem: { children: any[]; }) => childItem.children.forEach(collectKeys))
    }
    if (item.children) {
      item.children.forEach(collectKeys);
    }
  }

  // 遍历数组的每个元素及其子层级，收集所有 key
  arr.forEach(item => {
    if (item.ifBranch?.children) {
      item.ifBranch.children.forEach(collectKeys);
    }
    if(item.elseBranch?.children) {
      item.elseBranch.children.forEach(collectKeys);
    }
    if(item.elIfBranch && item.elIfBranch.length > 0) {
      item.elIfBranch.forEach((childItem: { children: any[]; }) => childItem.children.forEach(collectKeys))
    }
    if (item.children) {
      item.children.forEach(collectKeys);
    }
  });

  // 过滤掉被其他元素包含的第一层元素
  return arr.filter(item => !containedKeys.has(item.key));
}

function insertCommentInNode(
  nodes: any[],
  comment: { loc: { start: { line: number; column: number }; end: { line: number; column: number } }; commentType: any; value: any }
) {
  let inserted = false;

  for (let i = 0; i < nodes.length; i++) {
    const node = nodes[i];
    const commentLoc: any = comment.loc;

    // 判断注释是否在节点的范围内
    if (
      (commentLoc.end.line > node.loc.start.line && commentLoc.end.line < node.loc.end.line) ||
      (commentLoc.end.line === node.loc.end.line && commentLoc.end.column < node.loc.end.column)
    ) {
      // 检查常见的可能包含 body 的节点类型
      if (node.body && Array.isArray(node.body)) {
        insertCommentInNode(node.body, comment);
        inserted = true;
        break;
      } else if (node.body && typeof node.body === "object" && Array.isArray(node.body.body)) {
        insertCommentInNode(node.body.body, comment);
        inserted = true;
        break;
      }

      // 处理 `IfStatement` 和 `else if` 情况
      if (node.type === "IfStatement") {
        // 判断注释是否在 `consequent` 范围内
        if (isCommentWithinRange(commentLoc, node.consequent.loc)) {
          if (Array.isArray(node.consequent.body)) {
            insertCommentInNode(node.consequent.body, comment);
          } else if (node.consequent.body) {
            insertCommentInNode([node.consequent.body], comment);
          }
        }

        // 处理 `alternate` 的情况，包括 `else if` 和 `else`
        let currentAlternate = node.alternate;
        while (currentAlternate) {
          // 如果是 `IfStatement` 类型的 `alternate`（即 `else if`）
          if (currentAlternate.type === "IfStatement") {
            console.log('------当前currentAlternate:', currentAlternate, '---comment:', comment);
            if (isCommentWithinRange(commentLoc, currentAlternate.consequent.loc)) {
              if (Array.isArray(currentAlternate.consequent.body)) {
                insertCommentInNode(currentAlternate.consequent.body, comment);
              } else if (currentAlternate.consequent.body) {
                insertCommentInNode([currentAlternate.consequent.body], comment);
              }
            }
            currentAlternate = currentAlternate.alternate;
          } else if (currentAlternate.body && isCommentWithinRange(commentLoc, currentAlternate.loc)) {
            // 处理普通的 `else` 块
            if (Array.isArray(currentAlternate.body)) {
              insertCommentInNode(currentAlternate.body, comment);
            } else {
              insertCommentInNode([currentAlternate.body], comment);
            }
            break;
          } else {
            break;
          }
        }
      }

      inserted = true;
      break;
    } else if (
      commentLoc.end.line < node.loc.start.line ||
      (commentLoc.end.line === node.loc.start.line && commentLoc.end.column <= node.loc.start.column)
    ) {
      // 如果注释的位置在当前节点之前
      nodes.splice(i, 0, {
        type: "Comment",
        commentType: comment.commentType,
        value: comment.value,
        loc: commentLoc,
      });
      inserted = true;
      break;
    }
  }

  // 如果注释的位置在所有节点之后
  if (!inserted) {
    nodes.push({
      type: "Comment",
      commentType: comment.commentType,
      value: comment.value,
      loc: comment.loc,
    });
  }
}

// code 解析成抽象语法树
const astFn = function(str: string) {
  let tokens: any[] = [];
  try {
    console.log('---str', str);
    const codeStr = LibCodeStart + str + LibCodeEnd;
    const comments: any[] = [];
    // const codeStr = str;
    const astRoot: any = parse(codeStr, { 
      locations: true, 
      ecmaVersion: 2023,
      onComment: comments,
      // onToken: token => tokens.push(token)
    });
    console.log('---astRoot', astRoot);
    const singleLineComments = comments.filter(comment => comment.loc.start.column === 0);
    let astList = astRoot.body[astRoot.body.length - 1].body.body;
    console.log('------处理前：', astList);
    comments.forEach(comment => {
      insertCommentInNode(astList, comment);
    });
    // insertCommentsIntoAst(astList, singleLineComments);
    console.log('-----singleLineComments:', singleLineComments);
    console.log('----astList处理后:', astList);
    return astList
  } catch (error: any) {
    console.error('-----astFn.error', JSON.stringify(error));
    console.log('----tokens', tokens);
    if('loc' in error && 'line' in error.loc) {
      // if(error.loc.column === 0) {
      //   throw {
      //     ...error,
      //     errorLine: 0
      //   }
      // }
      throw {
        ...error,
        errorLine: error.loc.line - codelineNum,
      }
    }
    throw error
  }
}

// 抽象语法树转化成code
const generatedFn = (obj: any) => {
  const generatedCode = generate(obj);

  return generatedCode;
}

function getCookie(name: string) {
  let cookieArr = document.cookie.split(";");

  for(let i = 0; i < cookieArr.length; i++) {
      let cookiePair = cookieArr[i].split("=");

      // 删除cookie名称开头的空格并对比
      if(name == cookiePair[0].trim()) {
        // 返回对应的cookie值
        return decodeURIComponent(cookiePair[1]);
      }
  }

  return '';
}

// 全量转化code
const allTransFromCodeFn = (list: any, moduleList: any[]) => {
  let newCodeValue = '';

  list.forEach((item: any) => {
    console.log('-----item:', item)
    let hitObj = moduleList.filter(child => child.value === item.myType);
    console.log('---hitObj', hitObj);
    if(hitObj && hitObj.length > 0) {
      newCodeValue += hitObj[0].transformCodeFn(item);
    } else {
      // console.log('------转成item', item)
      newCodeValue += `${item.code}\n`
    }
  })

  return newCodeValue;
}

function getURLParams() {
  const searchParams: string[] | string = isBrowser() ? window.location.search?.substring(1).split('&') : '';
  const params: any = {};

  for (const param of searchParams) {
    const [key, value] = param.split('=');

    params[key] = value;
  }
  return params;
}

function isNotEmptyObject(obj: {}) {
  return Object.keys(obj).length > 0;
}

function getOperators(ast: any) {
  let operators: string[] = [];

  // 递归遍历AST节点
  function traverse(node: { type: string; left: any; right: any; operator: any; argument: any; }) {
    if (!node || typeof node !== 'object') return;

    // 如果是赋值表达式，递归遍历右边的表达式
    if (node.type === 'AssignmentExpression') {
      traverse(node.left);
      operators.push(node.operator);
      traverse(node.right); // 只需要遍历右边的表达式部分
    }

    // 如果是二元表达式，确保按顺序递归左右两边
    if (node.type === 'BinaryExpression' && node.operator) {
      traverse(node.left);  // 先递归左侧
      operators.push(node.operator);  // 然后记录运算符
      traverse(node.right); // 再递归右侧
    }

    // 对一元表达式特殊处理：如 -2 中的 -
    if (node.type === 'UnaryExpression') {
      traverse(node.argument); // 递归一元表达式的 argument 部分
    }
  }

  traverse(ast); // 从AST根节点开始遍历
  return operators; // 返回操作符列表
}
function analysisFn(data: any) {
  let obj: CountArr = { 
    typeKey: '',
    typeGroup: '',
    varTypeName: '',
    type: 3
  };

  if(data.type === 'MemberExpression') {
    let inputString = generatedFn(data);
    let resObj = formatObjItem(inputString);

    obj = {
      ...resObj
    }
  } else {
    if(data.type === 'UnaryExpression' && data.argument?.value) {   // 负数
      let thatTypeKey = data.operator ? Number(data.operator + data.argument.value) : '';
      obj.typeKey = thatTypeKey;
    }
    if(data.type === 'Literal' && (data.value || data.value === 0)) {   // 固定值正数
      obj.typeKey = data.value;
    }
    if(data.type === 'Identifier' && data.name) {   // 局部变量
      obj.type = 1;
      obj.varTypeName = '3';
      obj.typeKey = data.name;
    }
  }
  return obj;
}

function operationAnalysis(obj: any) {
  let output: { operation: string; type: number; typeGroup: string; typeKey: string | number; varTypeName: string; }[] = [];
  let operationArr: string[] = getOperators(obj);

  function recursionFn(item: any) {
    if('left' in item) {
      let data = item.left;
      if(data.type === 'BinaryExpression') {
        console.log('--------left.BinaryExpression: ', data);
        recursionFn(data);
      } else {
        console.log('---------else left.item: ', item)
        let res = analysisFn(data);

        output.push({
          ...res,
          operation: ''
        })
      }
    }
    if('right' in item) {
      let data = item.right;
      if(data.type === 'BinaryExpression') {
        console.log('--------right.BinaryExpression: ', data);
        recursionFn(data);
      } else {
        let res = analysisFn(data);

        output.push({
          ...res,
          operation: ''
        })
      }
    }
  }
  recursionFn(obj);

  output = output.map((item, index) => {
    return {
      ...item,
      operation: operationArr[index] || ''
    }
  })
  return output
}

function formatVar(string: string) {
  // string win.var_sample.default.qq
  let parts = string.split('.');
  let thatVarTypeName = parts[1] === 'var_sample' ? '1' : '2';
  return {
    type: 1,
    typeGroup: parts[2],
    typeKey: parts[3],
    varTypeName: thatVarTypeName
  }
}

function formatArr(string: string) {
  // string = win.array_sample.default[2]
  console.log('------formatArr: ', string);
  let parts = string.split('.');
  let thatVarTypeName = parts[1] === 'array_sample' ? '1' : '2';
  let match = string.match(/\[(.*?)\]/);
  console.log('----match', match);
  let extractedValue = '';
  let modifiedString = '';

  if (match && match[1]) {
    extractedValue = match[1];
    console.log("提取的值:", extractedValue);
    modifiedString = string.replace(/\[.*?\]/, '');
    console.log("修改后的字符串", modifiedString);
  } else {
    console.log('没有匹配到array')
  }
  return {
    type: 2,
    typeGroup: modifiedString.split('.')[2] || '',
    typeKey: extractedValue,
    varTypeName: thatVarTypeName
  }
}

function formatSystem(string: string) {
  let arr = string.split('.');
  console.log('-----系统变量：', arr);
  return {
    type: 1,
    typeGroup: arr[2],
    typeKey: arr[3],
    varTypeName: '4'
  }
}

function formatObjItem(string: string) {
  let arr = string.split('.');
  let obj: CountArr = {
    type: 3,
    typeGroup: '',
    typeKey: '',
    varTypeName: '3'
  }

  if(arrTypeArr.includes(arr[1])) {
    obj = formatArr(string);
  } else if(varTypeArr.includes(arr[1])) {
    obj = formatVar(string);
  } else if(systemTypeArr.includes(arr[1])) {
    obj = formatSystem(string);
  } else {
    obj.typeKey = isNaN(Number(arr[0])) ? arr[0] : Number(arr[0]);
    obj.type = isNaN(Number(arr[0])) ? 1 : 3;
  }

  return obj;
}

/**
 * 
 * @param params
 * @param params.type 类型 1：变量 2：数组 3:局部变量
 * @param params.varTypeName  1：普通 2：永久 3：系统
 * @param params.typeKey  变量名
 * @returns string
 */
function initVarOrArr(params: { type: any; varTypeName: string; typeGroup: any; typeKey: string | number; noTypeKey?: boolean }) {
  let varTypeNameStr = ``;
  let str: number | string = ``;
  // console.log('----params', params);
  switch (params.type) {
    case 1:
      {
        if(params.varTypeName === '3') {
          str = params.typeKey
        } else {
          varTypeNameStr = params.varTypeName === '1' ? 'var_sample' : params.varTypeName === '2' ? 'var_forever' : 'var_sys';
          str = params.noTypeKey ? `win.${varTypeNameStr}.${params.typeGroup}` : `win.${varTypeNameStr}.${params.typeGroup}.${params.typeKey}`;
        }
      }
      break;
    case 2:
      varTypeNameStr = params.varTypeName === '1' ? 'array_sample' : 'array_forever';
      str = params.noTypeKey ? `win.${varTypeNameStr}.${params.typeGroup}` :`win.${varTypeNameStr}.${params.typeGroup}[${params.typeKey}]`
      break;
    case 3:
      str = params.typeKey;
      break;
  }
  // console.log('-----initVarOrArr结果：', str);
  return str;
}

function conditionChildrenDataFn (item: any) {
  let { expression } = item;
  console.log('--conditionChildrenDataFn.expression', expression);
  let leftData = formatObjItem(generatedFn(expression.left));
  let rightData = formatObjItem(generatedFn(expression.right));
  console.log('----conditionChildrenDataFn Data', leftData, rightData);
  let childrenData: ConditionChildrenData =  {
    leftType: leftData.type, 
    leftTypeGroup: leftData.typeGroup,
    leftTypeKey: leftData.typeKey, 
    leftVarTypeName: leftData.varTypeName,
    operator: operatorOptions.find(item => item.text === expression.operator)?.value || 1,
    rightType: rightData.type,
    rightTypeGroup: rightData.typeGroup,
    rightTypeKey: rightData.typeKey, 
    rightVarTypeName: rightData.varTypeName,
  }

  return childrenData
}

function createUuid(){
  return uuidv4().replace(/-/g, '')
}

function findAlternatesCount(data: any) {
  console.log('---findAlternatesCount.data', data)
  let elIfBranch: any[] = [];
  let elseBranch: any = {
    data: false,
    children: [],
    code: ''
  };

  function recursiveCount(node: any) {
    console.log('---recursiveCount.node--1111111111', node);
    
    if(!node) {
      // 已最后层，null 说明没有else
      elseBranch.data = false;
    } else {
      if(node.type === 'IfStatement') {
        // else if
        elIfBranch.push({
          key: createUuid(),
          conditionType: node.test?.operator === '&&' ? 1 : 2,
          btnText: '',
          code: '',
          children: node.consequent.body,
          data: [],
          ast: node.test
        })
        recursiveCount(node.alternate);
      } else {
        // else
        elseBranch.children = node.body
        elseBranch.data = true;
      }
    }
  }

  if(data.alternate) {
    // 有else if或 else
    if(!data.alternate.body) {
      // 没有body 有else if
      console.log('-------data: 111', data);
      elIfBranch.push({
        key: createUuid(),
        conditionType: data.alternate.test.operator === '&&' ? 1 : 2,
        btnText: '',
        code: '',
        children: data.alternate.consequent.body,
        data: [],
        ast: data.alternate.test
      })
      recursiveCount(data.alternate.alternate);
    } else {
      // 有 else
      elseBranch.data = true;
      elseBranch.children = data.alternate.body
    }
  } else {
    // 没有else 或 else if 不用处理
    
  }
  
  console.log('----', {
    elIfBranch,
    elseBranch
  })
  return {
    elIfBranch,
    elseBranch
  };
}

// 递归函数，用于搜索条件与函数具有特定key的对象
function searchObjectByKey(obj: any, targe: any, data: any | any[], flag?: string) {
  console.log('---searchObjectByKey.0000000', obj, targe);
  const dataList = Array.isArray(data) ? data : [data];
  if (obj.key === targe.key) {
    if(targe.myIndex || targe.myIndex === 0) {
      // newList.splice(listItemActive as number+1, 0, data);
      console.log(targe, '-------dataList:', data);
      obj.children.splice(targe.myIndex+1, 0, data)
    } else {
      if(flag === 'unshift') {
        obj.children.unshift(...dataList);
        // obj.children.unshift(data);
      } else {
        obj.children.push(...dataList);
        // obj.children.push(data);
      }
    }
    console.log('---searchObjectByKey.obj', obj);
    return;
  }

  // 递归搜索ifBranch
  if (obj.ifBranch) {
    searchObjectByKey(obj.ifBranch, targe, data);
  }

  // 递归搜索elIfBranch数组中的每个对象
  if (obj.elIfBranch && Array.isArray(obj.elIfBranch)) {
      obj.elIfBranch.forEach((branch: any) => {
        searchObjectByKey(branch, targe, data);
      });
  }

  // 递归搜索elseBranch
  if (obj.elseBranch) {
    searchObjectByKey(obj.elseBranch, targe, data);
  }
}

/**
 * 
 * @param list 更新的数组
 * @param data 更新的内容
 * @param target 目标元素（往目标元素更新数据）
 * @param flag  数组前插入还是后
 */
function updateEventList(list: any[], data: EventItem | EventItem[], target: any, flag?: string) {
  console.log('----updateEventList.params', list, data, '----target:', target);
  // let newList = _.cloneDeep(list);
  const dataList = Array.isArray(data) ? data : [data];

  list.forEach((item,index) => {
    let key = target.key || (dataList.length === 1 ? dataList[0].key : null);

    if(item.key === key) {
      // 遍历每个 data 项并更新对应的数据
      console.log('------要更新的数据',dataList);
      dataList.forEach((dataItem, thatIndex) => {
        if (target) {
          searchObjectByKey(item, {...target, myIndex: target.myIndex + thatIndex}, dataItem, flag);
        } else {
          list[index] = { ...dataItem };
        }
      });

      return;
    }

    if (item.ifBranch) {
      console.log('-------ifBranch条件')
      updateEventList([item.ifBranch], dataList, target);
    }
  
    // 递归搜索elIfBranch数组中的每个对象
    if (item.elIfBranch && Array.isArray(item.elIfBranch)) {
        item.elIfBranch.forEach((branch: any) => {
          updateEventList([branch], dataList, target);
        });
    }
  
    // 递归搜索elseBranch
    if (item.elseBranch) {
      updateEventList([item.elseBranch], dataList, target);
    }

    if (item.children && Array.isArray(item.children)) {
      updateEventList(item.children, dataList, target);
    }
  })
  console.log('-----update eventlist', list);
  // return newList;
}

function tagFormatArr(inputString: string) {
  // console.log('----tagFormatArr.inputString:', inputString);

  // 正则表达式匹配 <tag> 标签及其内容
  const tagRegex = /<tag\s+style="([^"]*)">([^<]*)<\/tag>/g;
  const newLineRegex = /\n+/g; // 匹配换行符

  const result = [];
  let lastIndex = 0;
  let match;

  // 处理标签
  while ((match = tagRegex.exec(inputString)) !== null) {
    // 处理标签前的文本，包括换行符
    const precedingText = inputString.substring(lastIndex, match.index);
    
    // 处理换行符
    const newLineMatches = [...precedingText.matchAll(newLineRegex)];
    let lastPos = 0;

    newLineMatches.forEach((lineMatch, _index) => {
      const lineText = precedingText.substring(lastPos, lineMatch.index);
      if (lineText) {
        result.push({ label: lineText, style: '', newLine: false });
      }
      result.push({ label: '', style: '', newLine: true });
      lastPos = lineMatch.index + lineMatch[0].length;
    });

    // 添加最后一个换行符之后的文本
    const lastText = precedingText.substring(lastPos);
    if (lastText) {
      result.push({ label: lastText, style: '', newLine: false });
    }

    // 处理当前标签
    result.push({ label: match[2], style: match[1], newLine: false });
    
    lastIndex = tagRegex.lastIndex;
  }

  // 处理剩余文本（如果有的话）
  if (lastIndex < inputString.length) {
    const remainingText = inputString.substring(lastIndex);
    const newLineMatches = [...remainingText.matchAll(newLineRegex)];
    let lastPos = 0;

    newLineMatches.forEach((lineMatch, _index) => {
      const lineText = remainingText.substring(lastPos, lineMatch.index);
      if (lineText) {
        result.push({ label: lineText, style: '', newLine: false });
      }
      result.push({ label: '', style: '', newLine: true });
      lastPos = lineMatch.index + lineMatch[0].length;
    });

    // 添加最后一个换行符之后的文本
    const lastText = remainingText.substring(lastPos);
    if (lastText) {
      result.push({ label: lastText, style: '', newLine: false });
    }
  }

  return result;
}

function formatCssStyle(data: CssStyleData, flag?: boolean) {
  return {
    color: data.color,
    fontFamily: data.font,
    fontSize: data.fontSize,
    fontStyle: data.italic ? 'italic' : 'normal',
    textShadow: (data.shadowPos?.x || data.shadowPos?.y) ? `${data.shadowColor} ${data.shadowPos?.x}px ${data.shadowPos?.y}px` : '',
    WebkitTextStroke: data.strokeWidth && flag ? `${data.strokeWidth * 2}px ${data.strokeColor}` : 0,
  }
}

function findPath(data: any, targetKey: any, path = []) {
  for (let i = 0; i < data.length; i++) {
    const item = data[i];
    let currentPath = path.concat(item.title);

    if (item.key === targetKey) {
      return currentPath;
    }

    if (item.children && item.children.length > 0) {
      // 如果有子项，递归调用函数
      const foundPath: any = findPath(item.children, targetKey, currentPath);
      if (foundPath) return foundPath; // 如果在子项中找到，返回找到的路径
    }
  }
  return null; // 如果没有找到，返回 null
}

function stylesFormatTag(text: string, styles: any, globalStyle: string) {
  let result = '';
  let currentIndex = 0;

  styles.forEach((style: { offset: any; length: any; style: any; }) => {
      const { offset, length, style: className  } = style;

      // Add unstyled text before the current styled segment
      if (currentIndex < offset) {
        result += `<tag style="${globalStyle}">${text.substring(currentIndex, offset)}</tag>`;
      }

      // Add the styled segment
      const styledText = text.substring(offset, offset + length);
      result += `<tag style="${className || globalStyle}">${styledText}</tag>`;

      currentIndex = offset + length;
  });

  // Add any remaining unstyled text
  if (currentIndex < text.length) {
      result += `<tag style="${globalStyle}">${text.substring(currentIndex)}</tag>`;
  }
  return result;
}

function findResourceById(data: any, id: string) {
  return data.find((resource: { id: any; }) => resource.id === id);
}

function formatTime(time: number) {
  const minutes = Math.floor(time / 60);
  // 计算剩余秒数
  const remainingSeconds = time % 60;
  // 格式化为两位数
  const formattedMinutes = String(minutes).padStart(2, '0');
  const formattedSeconds = String(remainingSeconds).padStart(2, '0');

  return `${formattedMinutes}:${formattedSeconds}`;
}

const getNameArrFn = (list: EventItem[], listItemActive: any, isEdit: boolean) => {
  let currentName: string[] = [];
  console.log('------getNameArrFn', list, listItemActive, isEdit);
  function recursiveGetAllNames(obj: { [x: string]: any; name: any; tab: { name: any; }; key: string | number; children: any[]; }) {
    // 检查当前对象是否具有name属性并添加到数组
    console.log('-------obj:', obj);
    if(noCheckNameArr.includes(obj.myType)) return false;
    
    if (obj.name || obj.tab?.name) {
      if(isEdit) {
        currentName.push(obj.key !== listItemActive.key ? obj.name || obj.tab.name : '');
      } else {
        currentName.push(obj.name || obj.tab.name);
      }
    }

    // 检查当前对象的children属性并递归调用
    if (obj.children && Array.isArray(obj.children)) {
        obj.children.forEach((child: any) => recursiveGetAllNames(child));
    }

    // 检查ifBranch, elIfBranch, elseBranch并递归调用
    if(obj['ifBranch'] && Array.isArray(obj['ifBranch'].children)) {
      console.log('------ifBranch:', obj['ifBranch'])
      recursiveGetAllNames(obj['ifBranch'])
    }
    
    if(obj['elIfBranch']) {
      console.log('------elIfBranch11111111:', obj['elIfBranch'])
      obj.elIfBranch.forEach((child: any) => recursiveGetAllNames(child))
    }
    if(obj['elseBranch'] && Array.isArray(obj['elseBranch'].children)) {
      console.log('------elseBranch:', obj['elIfBranch'])
      recursiveGetAllNames(obj['elseBranch'])
    }
  }

  list.forEach((item: any) => {
    return recursiveGetAllNames(item)
  })

  return currentName
}
  // 获取对应组件的对象名数组
  const getObjNameFn = (
    list: EventItem[], 
    typeList: string[], 
    activeItem?: any
  ): any[] => {
    let typeNameArr: any[] = [];
    let stopSearching = false; // 用于停止递归的标志位
  
    function getAllTypeName(obj: any) {
      if (stopSearching) return; // 如果已停止搜索，直接返回
  
      // 检查当前对象
      if (typeList.includes(obj.myType)) {
        typeNameArr.push({ ...obj, value: obj.name || obj.tab?.name || '' });
      }
  
      // 如果当前对象是目标对象，设置标志位并停止递归
      if (activeItem && isNaN(activeItem) && obj.key === activeItem?.key.replace(/_/g, "")) {
        stopSearching = true;
        return;
      }
  
      // 检查当前对象的children属性并递归调用
      if (obj.children && Array.isArray(obj.children)) {
        for (const child of obj.children) {
          getAllTypeName(child);
          if (stopSearching) return; // 每次递归后检查是否停止
        }
      }
  
      // 检查 ifBranch, elIfBranch, elseBranch 并递归调用
      if (obj['ifBranch'] && Array.isArray(obj['ifBranch'].children)) {
        getAllTypeName(obj['ifBranch']);
        if (stopSearching) return;
      }
  
      if (obj['elIfBranch']) {
        for (const child of obj['elIfBranch']) {
          getAllTypeName(child);
          if (stopSearching) return;
        }
      }
  
      if (obj['elseBranch']) {
        getAllTypeName(obj['elseBranch']);
      }
    }
  
    for (let i = 0, len = list.length; i < len; i++) {
      let item = list[i];
  
      getAllTypeName(item);
    }
  
    return typeNameArr;
  };
  // 获取父元素
  const findParentNodeByKey = (nodes: any[], targetKey: string) => {
    let parentObj = null;

    const search = (nodeArray: any[]) => {
      nodeArray.forEach((obj) => {
        if (obj.children && obj.children.some((child: { key: string; }) => child.key === targetKey)) {
            const index = obj.children.findIndex((node: { key: string; }) => node.key === targetKey);
            console.log('-----找到了', obj, index);
            parentObj = {
              ...obj,
              myIndex: index
            }; // 找到具有目标key的子元素，当前obj是父元素
            return; // 找到父元素后，不需要继续搜索
        }

        if(obj.children) {
          search(obj.children);
        }
        // 递归搜索子节点、elIfBranch 和 elseBranch
        if (obj.ifBranch) {
            search([obj.ifBranch]);
        }
        if (obj.elIfBranch) {
            search(obj.elIfBranch);
        }
        if (obj.elseBranch) {
            search([obj.elseBranch]);
        }
      });
    };

    search(nodes); // 开始搜索
    console.log('----parentObj啊啊啊啊', parentObj)
    return parentObj;
  };

  function findConditionParentNode(nodes: EventItem[], targetKey: string) {
    const search = (nodeArray: EventItem[]): EventItem | undefined => {
      for(let obj of nodeArray) {
        // console.log('------findConditionParentNode.最外层', obj);
        if('ifBranch' in obj) {
          console.log('-----findConditionParentNode.obj', obj);
          if(obj.ifBranch.key === targetKey) return {...obj};
          const res = search(obj.ifBranch.children);
          if(res) return res;
        }
        if('elIfBranch' in obj) {
          const thatObj = obj as any;

          if(thatObj.elIfBranch.length > 0){
            for(let item of thatObj.elIfBranch) {
              if(item.key === targetKey) {
                return {...thatObj};
              }
              const res = search(thatObj.elIfBranch.children);
              if(res) return res;
            }
          }
        }
        if('elseBranch' in obj) {
          const thatObj = obj as any;

          if(thatObj.elseBranch.key === targetKey) return {...obj};
          
          const res = search(thatObj.elseBranch.children);
          if(res) return res;
        }
        if('children' in obj) {
          const res = search(obj.children);

          if(res) return res;
        }
      }
      return undefined;
    };

    return search(nodes); // 开始搜索
  }

  function findElementsUntilKey(arr: any[], targetKey: string) {
    const result = [];
  
    if(arr) {
      for (const item of arr) {
        result.push(item);
  
        if (item.key === targetKey) {
            break;
        }
  
        if (item.children && item.children.length > 0) {
            const childResult: any = findElementsUntilKey(item.children, targetKey);
            
            result.push(...childResult);
            if (childResult.some((child: { key: string; }) => child.key === targetKey)) {
                break;
            }
        }

        // 检查ifBranch, elIfBranch, elseBranch并递归调用
        if(item['ifBranch'] && item['ifBranch'].children.length > 0) {
          const childResult: any = findElementsUntilKey(item['ifBranch'].children, targetKey);
            
          result.push(...childResult);
          if (childResult.some((child: { key: string; }) => child.key === targetKey)) {
              break;
          }
        }
        
        if(item['elIfBranch'] && item['elIfBranch'].length > 0) {
          let elseIfFlag = false;
          for(let i = 0, len = item.elIfBranch.length; i < len; i++) {
            const child = item.elIfBranch[i];
            const childResult: any = findElementsUntilKey(child.children, targetKey);
            
            result.push(...childResult);
            if (childResult.some((someItem: { key: string; }) => someItem.key === targetKey)) {
              elseIfFlag = true;
              break;
            }
          }
          if(elseIfFlag) break;
        }
        if(item['elseBranch'] && item['elseBranch'].children.length > 0) {
          const childResult: any = findElementsUntilKey(item['elseBranch'].children, targetKey);
            
          result.push(...childResult);
          if (childResult.some((child: { key: string; }) => child.key === targetKey)) {
              break;
          }
        }
      }
    }
    
  
    return result;
  }

  function firstFindElementsUntilKey(arr: any[], targetKey: string) {
    const result = [];
  
    for (const item of arr) {
      result.push(item);

      if (item.key === targetKey) break;
    }
  
    return result;
  }

// 获取图片分辨率
const readImageDimensions = (file: File): Promise<{ width: number; height: number }> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new window.Image();
      img.src = e.target?.result as string;

      img.onload = () => {
        resolve({ width: img.width, height: img.height });
      };

      img.onerror = () => {
        reject(new Error(text.message36));
      };
    };

    reader.onerror = () => {
      reject(new Error(text.message37));
    };

    reader.readAsDataURL(file);
  });
};

/**商品名正则匹配 */
export const goodsNameReg = /^(?!\d)(?!.*\n)[\u4E00-\u9FA5A-Za-z0-9가-힣\u3040-\u309F\u30A0-\u30FF\u4E00-\u9FAF\u0E00-\u0E7F_\s]+$/ 

/**获取代码类型的字符串  默认模板字符串 type 1 单引号字符串 */
export const getCodeString= (str:string,type?:number)=>{
  str = typeof str === 'string' ? str : ''
  try{
    if(type===1){
      return "'"+str.replaceAll("\\","\\\\").replaceAll("'","\\'").replaceAll("\n","\\n")+"'"
    }else{
      return "`"+str.replaceAll("\\","\\\\").replaceAll("`","\\`")+"`"
    }
  }catch(e){
    console.error('transform code error',e)
    return "`"+str+"`"
  }
}

/**获取整数数值 */
export const getInteger = (num:any)=>{
  try {
    return Math.round(Number(num)) || 0
  }catch(e){
    console.error('getInteger.error',e)
    return 0
  }
}

  const insertText = (editorState: EditorState, text: any, style: string) => {
    let newEditorState = EditorState.moveFocusToEnd(editorState);
    const contentState = editorState.getCurrentContent();
    const selectionState = editorState.getSelection();
    const currentInlineStyle = editorState.getCurrentInlineStyle().add(style);

    const newContentState = Modifier.insertText(contentState, selectionState, text, currentInlineStyle);
    newEditorState = EditorState.push(editorState, newContentState, 'insert-characters');

    const newSelection = SelectionState.createEmpty(newEditorState.getSelection().getAnchorKey()).merge({
      anchorOffset: newEditorState.getSelection().getStartOffset() + text.length,
      focusOffset: newEditorState.getSelection().getStartOffset() + text.length,
    });

    newEditorState = EditorState.forceSelection(newEditorState, newSelection);
    newEditorState = EditorState.moveFocusToEnd(newEditorState);

    return newEditorState;
  };

  const getTagContent = (text: string) => {
    // 使用正则表达式提取内容
    const regex = /">(.*?)<\/tag>/g;
    let matches;
    const extractedTexts = [];

    while ((matches = regex.exec(text)) !== null) {
        extractedTexts.push(matches[1]);
    }

    return extractedTexts.join('');
  }

  const increaseImageWidth = (originalWidth: number, originalHeight: number, newWidth: number): number => {
    const scale = newWidth / originalWidth;
    const newHeight = originalHeight * scale;
    return newHeight;
  }
  const increaseImageHeight = (originalHeight: number, originalWidth: number, newHeight: number): number => {
    const scale = newHeight / originalHeight;
    const newWidth = originalWidth * scale;
    return newWidth;
  }

  function filterByKey(data: any[], targetKey: any) {
    return data.filter(item => {
      // console.log('-----filterByKey:', item, targetKey, 22222222222);
        if (item.key === targetKey) {
          return false;
        }

        if(item.viewChildren && item.viewChildren.length > 0) {
          item.viewChildren = filterByKey(item.viewChildren, targetKey);
        }

        return true;
    });
  }

  function initPreviewList(list: any[], newKey?: string ) {

    let renderList = list.filter(item => renderComponents.includes(item.myType));

    // 创建一个查找表，key 是 tab.name，value 是对应的元素
    const lookup: { [key: string]: any } = {};
    renderList.forEach(item => {
      let name = item.name || item.tab?.name;
    
      if(item.key === newKey) {
        lookup[`preview_${name}_${newKey}`] = item;
      } else {
        lookup[`preview_${name}`] = item;
      }
      
      item.viewChildren = []; // 初始化 viewChildren 数组
    });

    // 遍历数据，构建层级关系
    renderList.forEach(item => {
      if (item.in_node_name && lookup[`preview_${item.in_node_name}`]) {
        // 如果有父级节点，将当前元素添加到父级的 viewChildren 数组中
        lookup[`preview_${item.in_node_name}`].viewChildren.push(item);
      }
    });

    
    // 返回顶级节点（没有父级节点的元素）
    const nList = renderList.filter(item => !item.in_node_name || !lookup[`preview_${item.in_node_name}`]);
    return nList
    // return newList;
  }

  export function initPreviewList1(list: any[],actControlName?:string[]) {
    list = JSON.parse(JSON.stringify(list))
    // console.log('渲染列表1',list)
    // const flatRenderList:any[]=[]
    const renderObj:any={}
    const totalList:any[]=[]
    /**插入节点 */
    const insertNode = (node:any)=>{
      if(layerComponents.includes(node?.myType)){
        node.viewChildren=[]
      }
      if(node?.tab?.name && !renderObj[node.tab.name]){
        renderObj[node.tab.name]=node
      }
      if(!node?.in_node_name){
        totalList.push(node)
      }else{
        if(node?.in_node_name === node?.tab?.name)return
        const layerNode =  renderObj[node?.in_node_name];

        if(layerNode?.myType === 'createChat' && layerNode.sort === 'ChatSortType.BottomToTop')
          layerNode?.viewChildren?.unshift?.(node)
        else layerNode?.viewChildren?.push?.(node)
      }
    }
    /**插入动效 */
    const insertAction = (node:any)=>{
      const renderNode = renderObj[node.target_name]
      // const renderNode = flatRenderList.find(renderNode => renderNode?.tab?.name === node.target_name)
      renderNode?.actionList?.push?.(node)
    }
    list.forEach(node=>{
      if(renderComponents.includes(node?.myType)){
        node.actionList=[]
        insertNode(node)
        return
      }
      if(previewActionComponents.includes(node?.myType)){
        node?.target_name && insertAction(node)
        return
      }
    })
    if(actControlName){
      const nameList=[...actControlName]
      const upIndex = (nodeName:string)=>{
        const renderNode = renderObj[nodeName]
        renderNode.actionList?.push({
          myType: "act_changeIndex",
          indexTo:999999999
        })
        if(renderNode?.in_node_name && renderObj[renderNode.in_node_name]?.viewChildren && !nameList.includes(renderNode?.in_node_name) ){
          nameList.push(renderNode?.in_node_name)
          upIndex(renderNode?.in_node_name)
        }
      }
      nameList.forEach(nodeName=>upIndex(nodeName))
    }
    console.log('数据item处理完毕',totalList)
    return totalList 
  }

  function findFirstFilePath(node: TabData, path: string[] = []): { node: TabData, path: string[] } | null {
    const currentPath = [...path, node.key];

    // 如果当前节点是文件，返回它的 key 和路径
    if (!('children' in node)) {
        return { node: node, path: currentPath };
    }

    // 如果当前节点是文件夹，则遍历 children 并递归寻找文件
    if(node.children) {
      for (let child of node.children) {
          const result = findFirstFilePath(child, currentPath);
          if (result) {
              return result;
          }
      }
    }

    // 如果遍历完所有 children 仍没有找到文件，返回 null
    return null;
  }

  function findElementPath(data: any[], targetKey: string) {
    function search(nodes: any[], path: string[]): string[] | null {
        for (let node of nodes) {
            const currentPath = [...path, node?.tab?.name || ''];
            
            if (node.key === targetKey) {
                return currentPath
            }

            if (node.viewChildren && node.viewChildren.length > 0) {
                const result = search(node.viewChildren, currentPath);
                if (result) {
                    return result;
                }
            }
        }
        return null;
    }

    return search(data, []);
  }

  function findTreeNodePath(data: any[], targetKey: string) {
    function search(nodes: any[], path: string[]): any | null {
      for (let node of nodes) {
          const currentPath = [...path, node];
          
          if (node.key === targetKey) {
              return {
                path: currentPath,
                node: node
              }
          }

          if (node.children && node.children.length > 0) {
              const result = search(node.children, currentPath);
              if (result) {
                  return result;
              }
          }
      }
      return null;
  }

  return search(data, []);
  }

  function findNodeByKey(list: EventItem[], targetKey: string) {
    function search(nodes: EventItem[], key: string): EventItem | BranchData | ElseItemData | undefined  {
      for(let item of nodes) {
        // console.log('-------找一找findNodeByKey: ', key, item.key, item);
        if(item.key === key) return item;

        if ('children' in item && item?.children && item.children.length > 0) {
          const res = search(item.children, key);
          
          if(res) return res;
        }

        // 检查ifBranch, elIfBranch, elseBranch并递归调用
        if('ifBranch' in item) {
          if(item.ifBranch.key === key) return item.ifBranch;
          if(item.ifBranch && item.ifBranch.children.length > 0) {
            const res = search(item.ifBranch.children, key);

            if(res) return res;
          }
        }
      
        if('elIfBranch' in item && item['elIfBranch'] && item['elIfBranch'].length > 0) {
          for(let i = 0, len = item.elIfBranch.length; i < len; i++) {
            const child = item.elIfBranch[i];

            if(child.key === key) return child
            if(child.children && child.children.length > 0) {
              const res = search(child.children, key);

              if(res) return res;
            }
          }
        }
        if('elseBranch' in item) {
          if(item.elseBranch.key === key) return item.elseBranch;
          if(item['elseBranch'] && item['elseBranch'].children.length > 0) {
            const res = search(item.elseBranch.children, key);

            if(res) return res;
          }
          
        }
      }
    }
    
    return search(list, targetKey);
  }
  const hasChildrenKeys = (list: EventItem[]): string[] => {
    let arr: string[] = [];

    function search(nodes: EventItem[]) {
      nodes.forEach((item) => {
        switch (item.myType) {
          case 'function':
            {
              const thatItem = item as FunctionData;

              arr.push(thatItem.key);
              thatItem.children.length > 0 && search(thatItem.children);
            }
            break;
          case 'WhileStatement':
            {
              const thatItem = item as WhileData;
  
              arr.push(thatItem.key);
              thatItem.ifBranch.children.length > 0 && search(thatItem.ifBranch.children);
            }
            break;
          case 'condition':
            {
              const thatItem = item as ConditionData;
              
              arr.push(thatItem.key);
              arr.push(thatItem.ifBranch.key);
              thatItem.ifBranch.children.length > 0 && search(thatItem.ifBranch.children);
              if ('elIfBranch' in thatItem && thatItem.elIfBranch.length > 0) {
                thatItem.elIfBranch.forEach(child => {
                  arr.push(child.key);
                  child.children.length > 0 && search(child.children);
                })
              }
              if ('elseBranch' in thatItem && thatItem.elseBranch) {
                arr.push(thatItem.elseBranch.key);
                thatItem.elseBranch.children.length > 0 && search(thatItem.elseBranch.children);
              }
            }
        }
      })
    }

    search(list)
    
    return arr;
  }

  /**
   * 更新嵌套字段的工具函数
   */
  function updateNestedField(obj: any, path: string[], value: any): any {
    if (path.length === 0) return obj;
    const [key, ...rest] = path;
    return {
      ...obj,
      [key]: rest.length ? updateNestedField(obj[key], rest, value) : value,
    };
  }

  /**
   * 线性展开数据
   */
  function flattenTree(tree: EventItem[], result: string[] = []) {
    for (const item of tree) {
      result.push(item.key); // 添加当前节点
      if ('children' in item && item?.children && item.children.length > 0) {
        flattenTree(item.children, result)
      }

      // 检查ifBranch, elIfBranch, elseBranch并递归调用
      if('ifBranch' in item) {
        flattenTree(item.ifBranch.children, result)
      }
      if('elIfBranch' in item && item['elIfBranch'] && item['elIfBranch'].length > 0) {
        for(let i = 0, len = item.elIfBranch.length; i < len; i++) {
          flattenTree(item.elIfBranch[i].children, result)
        }
      }
      if('elseBranch' in item) {
        flattenTree(item.elseBranch.children, result)
      }
    }
    return result;
  }

  /**
   * 获取所有元素
   */
  function getAllChildren(list: EventItem[], result: EventItem[] = []): EventItem[] {
    for (const item of list) {
      result.push(item);
      if ('children' in item && item?.children && item.children.length > 0) {
        getAllChildren(item.children, result)
      }
  
      // 检查ifBranch, elIfBranch, elseBranch并递归调用
      if('ifBranch' in item) {
        getAllChildren(item.ifBranch.children, result)
      }
      if('elIfBranch' in item && item['elIfBranch'] && item['elIfBranch'].length > 0) {
        for(let i = 0, len = item.elIfBranch.length; i < len; i++) {
          getAllChildren(item.elIfBranch[i].children, result)
        }
      }
      if('elseBranch' in item) {
        getAllChildren(item.elseBranch.children, result)
      }
    }
    
    return result;
  }

  /** 格式化预设对话框列表 */
  function formatDialogList(data: string) {
    try {
      let uIListRes = data && data !== 'null' ? JSON.parse(data) : [];
      let dialogListRes = []
      
      console.log('-------uIListRes:', uIListRes);
      if(uIListRes.length > 0) {
        const dialogObj = uIListRes.find((item: { key: string; title: string; }) => item.key === '0-2');
        dialogListRes = dialogObj?.children.map((item: { key: string; title: string; isDefault?: boolean; }) => {
          return {
            value: item.key,
            label: item.title,
            isDefault: item.isDefault || false
          }
        })
      }
      return dialogListRes
    } catch (error) {
      console.error('------formatDialogList.error', error);
    }
    
  }

  function getLabelTextFn(label: string) {
    switch (label) {
      case 'zh-CN':
        return text.language2;
      case 'en-US':
        return text.language3;
      case 'ko-KR':
        return text.language4;
      case 'ja-JP':
        return text.language5;
      case 'zh-TW':
        return text.language6;
      default:
        return label;
    }
  }

const gettingResourceQueue: Function[] = [];
/**获取资源 */
export async function getResourcebyIds(ids: string[]): Promise<Record<string,ResourceInfo>> {
  let resource = store.getState().resource.data
  ids = ids.filter(id => !!id && !resource[id])
  if (!ids.length) return {...resource}
  if (ids.some(id => !resource[id])) {
    await new Promise<void>(resolve => {
      gettingResourceQueue.push(resolve)
      gettingResourceQueue[0]===resolve && resolve()
    })
    resource = store.getState().resource.data
    ids = ids.filter(id => !!id && !resource[id])
    if(ids.length){
      await store.dispatch(fetchResourceInfo({ids}))
      resource = store.getState().resource.data
    }
    gettingResourceQueue.shift()
    gettingResourceQueue[0]?.()
  }
  return {...resource}
}

const gettingDialogQueue: Function[] = [];
/**获取ui对话框 */
export async function getDialogbyIds(ids: string[]): Promise<RootState['resource']['uiDialog']> {
  let resource = store.getState().resource.uiDialog
  console.log('---resource', resource);
  ids = ids.filter(id => !!id && !resource[id])
  if (!ids.length) return {...resource}
  if (ids.some(id => !resource[id])) {
    await new Promise<void>(resolve => {
      gettingDialogQueue.push(resolve)
      gettingDialogQueue[0]===resolve && resolve()
    })
    resource = store.getState().resource.uiDialog
    ids = ids.filter(id => !!id && !resource[id])
    if(ids.length){
      await store.dispatch(fetchUidiogiaInfo({ids}))
      resource = store.getState().resource.uiDialog
    }
    gettingDialogQueue.shift()
    gettingDialogQueue[0]?.()
  }
  return JSON.parse(JSON.stringify({...resource}))
}

const replaceAllPlaceholders = (thatEditorState: EditorState) => {
  const contentState = thatEditorState.getCurrentContent();
  const blockMap = contentState.getBlockMap();

  const regex = /\$\{[^}]+\}/g;  // 匹配 ${...} 的形式
  let newContentState = contentState;

  // 遍历每个内容块，查找匹配的占位符
  blockMap.forEach((block) => {
    if(!block) return false;
    const blockKey = block.getKey();
    const text = block.getText();
    let matches = [];
    let matchArr;

    // 找到每个块中的所有占位符
    while ((matchArr = regex.exec(text)) !== null) {
      const match = matchArr[0];  // ${...}
      const start = matchArr.index;  // ${ 开始位置
      const end = start + match.length;  // } 结束位置

      // 记录匹配到的位置
      matches.push({ start, end });
    }

    // 从后往前遍历替换，避免索引错乱
    for (let i = matches.length - 1; i >= 0; i--) {
      const { start, end } = matches[i];

      // 创建 SelectionState 来选择整个 ${...} 部分
      const selectionState = SelectionState.createEmpty(blockKey).merge({
        anchorOffset: start,
        focusOffset: end,
      });
      const inlineStyle = block.getInlineStyleAt(start);

      // 使用 Modifier.replaceText 来替换占位符的文本，保留 ${} 并将中间内容替换为 '0000'
      newContentState = Modifier.replaceText(
        newContentState,
        selectionState,
        '${0000}', // 替换为 ${0000}
        inlineStyle
      );
    }
  });

  // 更新 EditorState 并渲染新的内容
  const newEditorState = EditorState.push(
    thatEditorState,
    newContentState,
    'insert-characters'
  );

  return newEditorState;
};

const strReplaceAllPlaceholders = (str: string) => {
  // 替换所有占位符
  const regex = /\$\{[^}]+\}/g;
  return str.replace(regex, '${0000}');
}

/**变量函数命名测试 */
export const checkVarNameAble = (name:string):boolean => {
  if(!name)return false
  return /^(?!\d)[\u4E00-\u9FA5A-Za-z0-9가-힣\u3040-\u309F\u30A0-\u30FF\u4E00-\u9FAF\u0E00-\u0E7F_]+$/.test(name)
}

/**计算缩放值 1为100% */
export const getScale = (contentSize:{width:number;height:number},boxSize:{width:number;height:number}):number=>{
  const { width, height } = boxSize
  let isHorizontalMode = true
  if (contentSize.width >= contentSize.height) {
    isHorizontalMode = width / contentSize.width * contentSize.height <= height
  } else {
    isHorizontalMode = height / contentSize.height * contentSize.width > width
  }
  return isHorizontalMode ? width / contentSize.width : height / contentSize.height
}

function deepMerge(target: any, source: any, arrObj?: any) {
  const res = _.cloneDeep(target);
  for (const key in source) {
    if (Array.isArray(source[key]) && Array.isArray(res[key])) {
      // 递归合并数组中的对象
      res[key] = source[key].map((item: any) => {
        if (typeof item === 'object') {
          return deepMerge(arrObj, item);
        }
        return item;
      });
    } else if (source[key] instanceof Object && key in res) {
      res[key] = deepMerge(res[key], source[key]);
    } else {
      res[key] = source[key];
    }
  }
  return res;
}

function formatNumberToW(num: number) {
  if (num < 10000) {
    return num.toString(); // 小于1万直接返回原数字
  }
  const result = (num / 10000).toFixed(1); // 除以1万并保留一位小数
  return result + 'w'; // 加上 'w' 单位
}

function getVerticalTextAlignCss(value: string) {
  let newObj: any = {
    width: '100%',
    position: 'absolute'
  }

  switch (value) {
    case 'VerticalTextAlignment.CENTER':
      newObj.top = '50%';
      newObj.transform = 'translateY(-50%)';
      break;
    case 'VerticalTextAlignment.BOTTOM':
      newObj.bottom = 0;
      break;
    default:
      newObj.top = 0;
      break;
  }

  return newObj
}

function isSelectNodeFn(list: any, key: string) {
  return list.some((item: any)=>item.id === key)
}
function takeUpModal() {
  return new Promise((resolve, reject) => {
    Modal.confirm({
      okText: text.confirm,
      cancelText: text.cancel,
      centered: true,
      maskClosable: false,
      title: text.tip,
      content: text.message41,
      onOk: async () => {
        resolve(true)
      },
      onCancel: () => {
        reject(false)
      }
    })
  });
}
async function isTakeUpModal(loockNodes: any, key: string, authority: number) {
  if (!isSelectNodeFn(loockNodes, key)) return true; 

  if (authority === 0) {
    const isModal = await takeUpModal();
    if (!isModal) return false; // 阻止后续代码执行
  } else {
    message.warning(text.message40);
    return false; // 阻止后续代码执行
  }

  return true;
}

/**获取Ui对话框初始化数据 */
export const getUiDialogInitData = (inpGameSize?: { width: number, height: number }): DialogForm => {
  const gameSize = inpGameSize || store.getState().info.gameSize
  const vertical = gameSize.height > gameSize.width
  const originWidth = vertical ? 720 : 1280
  const getDefaultImg = (data?: Partial<ImgSelectProps>): ImgSelectProps => ({ width: 0, height: 0, id: '', name: '', url: '', size: 0, time: 0, ...data })
  const obj: DialogForm = {
    mode: ['name', 'avatar', 'bg'],
    text: { index: 0, w: 822, h: 80, x: 23, y: 16, horizontalAlign: 'LEFT', verticalAlign: 'TOP', lineHeight: 1, ...vertical ? { w: 473, h: 144, x: 95, y: 41 } : null },
    name: { index: 0, w: 162, h: 36, x: -305, y: -75, fontFamily: 'AlibabaPuHuiTi', fontSize: 24, bold: false, italic: false, color: 'rgb(0, 0, 0)', ...vertical ? { w: 162, h: 36, x: -60, y: -106 } : null },
    block: { w: 1280, h: 220, x: 0, y: 250, ...vertical ? { width: 720, height: 300, w: 720, h: 300, x: 0, y: 490 } : null },
    talkbgImg: { index: 0, width: 1280, height: 180, w: 1280, h: 180, url: '', name: '', id: '', opacity: 100, x: 0, y: 20, ...vertical ? { width: 720, height: 220, w: 720, h: 220, x: 0, y: 40 } : null },
    isAlphaHit: true,
    avatar: { index: 0, width: 140, height: 220, w: 140, h: 220, url: '', name: '', id: '', opacity: 100, x: -496, y: 1, ...vertical ? { width: 190, height: 300, w: 190, h: 300, x: -265 } : null },
    roleType: '',
    avatarSpine: { scale: 100, skinData: [], animationData: [], type: 0, timeScale: 1, loopCount: -1, playDelay: 1000, opacity: 100, horizontalFlip: false, verticalFlip: false, res_id: '', },
    nameBgImg: { index: 0, width: 185, height: 59, w: 185, h: 59, url: '', name: '', id: '', opacity: 100, x: -303, y: -76, ...vertical ? { x: -60, y: -106 } : null },
    dialogType: 'reserve',
    hideBtnData: { content: '', content2: '', has: true, scale: 100, x: 400, y: 50 },
    hideBtnSN: getDefaultImg({ width: 50, height: 50 }),
    hideBtnSH: getDefaultImg(),
    hideBtnSP: getDefaultImg(),
    hideBtnHN: getDefaultImg(),
    hideBtnHH: getDefaultImg(),
    hideBtnHP: getDefaultImg(),
    autoBtnData: { has: true, scale: 100, x: 460, y: 50, content: '',content2:'' },
    autoBtnSN: getDefaultImg({ width: 50, height: 50 }),
    autoBtnSH: getDefaultImg(),
    autoBtnSP: getDefaultImg(),
    autoBtnAN: getDefaultImg(),
    autoBtnAH: getDefaultImg(),
    autoBtnAP: getDefaultImg(),
  }
  const whiteArr = ['fontSize', 'opacity', 'lineHeight', 'scale', 'index']
  function getNewSize(obj: Record<string, any>) {
    for (let k in obj) {
      if (typeof obj[k] === 'number' && !whiteArr.includes(k)) {
        obj[k] = getInteger(obj[k] * gameSize.width / originWidth)
      }
      if (typeof obj[k] === 'object') {
        getNewSize(obj[k])
      }
    }
  }
  getNewSize(obj)
  return obj
}

/**对话框内容解析,tag标签处理 */
export const getDialogContentText = (html: string) => {
  if (typeof html === 'string') {
    try {
      // 加载 HTML 字符串
      const $ = cheerio.load(html);

      // 将没有标签的文本加入标签
      $('body').contents().each(function () {
        const text = $(this).text();
        if (this.type === 'text' && text) {
          const newText = $('<tag>').text(text).attr('style', 'global_dialog')
          $(this).replaceWith(newText)
        }
      });
      return $('body').html() || ''
    } catch (e) {
      console.log('标签字符串解析错误', e)
    }
  }
  return ''
}

/**ui对话框转cocos对话框数据 */
export const uiDialogToCocosDialog = (uiData: DialogForm, cocosData?: OpenDialogData): OpenDialogData => {
  const initUidata = getUiDialogInitData()
  const OpenDialogDefaultDataStr = JSON.stringify(OpenDialogDefaultData)
  uiData = merge(JSON.parse(JSON.stringify(initUidata)), JSON.parse(JSON.stringify(uiData)))
  cocosData = merge(JSON.parse(OpenDialogDefaultDataStr), JSON.parse(cocosData ? JSON.stringify(cocosData) : OpenDialogDefaultDataStr)) as OpenDialogData
  let roleType = ''
  uiData?.roleType === 'spine' && (roleType = 'spine')
  const avatarSpine = uiData.avatarSpine || initUidata.avatarSpine
  const { scale: spineScale, ...skeleton } = avatarSpine
  return {
    ...cocosData,
    bottom: {
      ...cocosData.bottom,
      node: { position: { x: uiData.block.x, y: uiData.block.y } },
      transform: { size: { width: uiData.block.w, height: uiData.block.h } },
    },
    hasBg: uiData.mode.includes('bg'),
    bg: {
      node: { position: { x: uiData.talkbgImg.x, y: uiData.talkbgImg.y }, index: uiData.talkbgImg.index },
      transform: { size: { width: uiData.talkbgImg.w, height: uiData.talkbgImg.h } },
      sprite: { ...cocosData.bg.sprite, res_id: '$' + uiData.talkbgImg.id },
      isAlphaHit: true
    },
    hasRoleName: uiData.mode.includes('name'),
    roleNameBG: {
      node: { position: { x: uiData.nameBgImg.x, y: uiData.nameBgImg.y }, index: uiData.nameBgImg.index },
      transform: { size: { width: uiData.nameBgImg.w, height: uiData.nameBgImg.h } },
      sprite: { ...cocosData.roleNameBG.sprite, res_id: '$' + uiData.nameBgImg.id }
    },
    roleNameContent: {
      node: { position: { x: uiData.name.x, y: uiData.name.y }, index: uiData.name.index },
      transform: { size: { width: uiData.name.w, height: uiData.name.h } },
      label: { ...cocosData.roleNameContent.label, color: uiData.name.color, font: uiData.name.fontFamily, fontSize: uiData.name.fontSize, isBold: uiData.name.bold, isItalic: uiData.name.italic }
    },
    hasRoleAvatar: uiData.mode.includes('avatar'),
    roleAvatar: {
      node: { position: { x: uiData.avatar.x, y: uiData.avatar.y }, index: uiData.avatar.index },
      transform: { size: { width: uiData.avatar.w, height: uiData.avatar.h } },
      sprite: { ...cocosData.roleAvatar.sprite, res_id: '$' + uiData.avatar.id }
    },
    dialogContent: {
      node: { position: { x: uiData.text.x, y: uiData.text.y }, index: uiData.text.index },
      transform: { size: { width: uiData.text.w, height: uiData.text.h } },
      label: { ...cocosData.dialogContent.label, horizontalAlign: `HorizontalTextAlignment.${uiData.text.horizontalAlign}`, spacing: uiData.text.lineHeight, string: `${cocosData.dialogContent?.label?.string || ''}` },
    },
    dialogType: `DialogType.${uiData.dialogType}`,
    roleType,
    roleSpine: {
      node: { position: { x: uiData.avatar.x, y: uiData.avatar.y }, scale: { x: spineScale, y: spineScale }, index: uiData.avatar.index },
      skeleton: { ...skeleton }
    },
    hasHideBtn: !!uiData.hideBtnData.has,
    hideDialogBtn: {
      node: {
        position: { x: uiData.hideBtnData.x, y: uiData.hideBtnData.y },
        scale: { x: uiData.hideBtnData.scale, y: uiData.hideBtnData.scale }
      },
      transform: {
        anchor: { x: 0.5, y: 0.5 },
      },
      button: {
        content: uiData.hideBtnData.content,
        contentStyle: 'global_text',
        nRes_id2: uiData.hideBtnHN.id ? `$${uiData.hideBtnHN.id}` : '',
        pRes_id2: uiData.hideBtnHP.id ? `$${uiData.hideBtnHP.id}` : '',
        hRes_id2: uiData.hideBtnHH.id ? `$${uiData.hideBtnHH.id}` : '',
        nRes_id: uiData.hideBtnSN.id ? `$${uiData.hideBtnSN.id}` : '',
        pRes_id: uiData.hideBtnSP.id ? `$${uiData.hideBtnSP.id}` : '',
        hRes_id: uiData.hideBtnSH.id ? `$${uiData.hideBtnSH.id}` : '',
        content2: uiData.hideBtnData.content2
      }
    },
    hasAutoBtn: !!uiData.autoBtnData.has,
    autoRunBtn: {
      node: {
        position: { x: uiData.autoBtnData.x, y: uiData.autoBtnData.y },
        scale: { x: uiData.autoBtnData.scale, y: uiData.autoBtnData.scale }
      },
      transform: {
        anchor: { x: 0.5, y: 0.5 },
      },
      button: {
        content: uiData.autoBtnData.content,
        content2: uiData.autoBtnData.content2,
        contentStyle: 'global_text',
        nRes_id: uiData.autoBtnSN.id ? `$${uiData.autoBtnSN.id}` : '',
        hRes_id: uiData.autoBtnSH.id ? `$${uiData.autoBtnSH.id}` : '',
        pRes_id: uiData.autoBtnSP.id ? `$${uiData.autoBtnSP.id}` : '',
        nRes_id2: uiData.autoBtnAN.id ? `$${uiData.autoBtnAN.id}` : '',
        hRes_id2: uiData.autoBtnAH.id ? `$${uiData.autoBtnAH.id}` : '',
        pRes_id2: uiData.autoBtnAP.id ? `$${uiData.autoBtnAP.id}` : '',
      }
    },
  }
}

/**ui对话框保存数据json字符串获取 */
export const getUiDialogDataStr = (inputData: DialogForm) => {
  const data = uiDialogToCocosDialog(inputData)
  data.key = ''
  switch (data.dialogType) {
    case 'DialogType.reserve': { (data as any).dialogType = 0; break }
    case 'DialogType.delayClick': { (data as any).dialogType = 1; break }
    case 'DialogType.changePage': { (data as any).dialogType = 2; break }
    case 'DialogType.lineFeed': { (data as any).dialogType = 3; break }
    case 'DialogType.clickLineFeed': { (data as any).dialogType = 4; break }
    default: break;
  }
  const code = JSON.stringify(data)
  const obj = {
    data: inputData,
    code
  }
  return JSON.stringify(obj)
}

/**any获取boolean , 非boolean返回设置的默认值 */
export const getBooleanfromAny = (inp: any, defaultValue?: boolean): boolean => {
  if (typeof inp === 'boolean') return inp
  return !!defaultValue
}

const ifBranchTransformFn = (item: any) => {
  // console.log('----ifBranchTransformFn.item:', item)
  // console.log('------ifBranchTransformFn: ', generatedFn(item))
  let ifBranchCode = generatedFn(item.test);
  let body = item.consequent || item.body;
  let ifBranch: any = { 
    code: '',
    conditionType: item.test.operator === '&&' ? 1 : 2,
    btnText: ifBranchCode,
    key: createUuid(),
    children: body.body && body.body.length > 0 ? astToObjFn(body.body) : [],
    data: []
  };

  console.log('------第一步 ifBranch:',item, ifBranch);
  if(item.test.operator !== '&&' && item.test.operator !== '||') {
    let itemData: any = {
      conditionType: 1,
      children: []
    }
    itemData.conditionType = 1;
    let childrenData = conditionChildrenDataFn(astFn(ifBranchCode)[0]);

    itemData.children.push(childrenData);
    console.log('------第二步的只有一个条件：', itemData)
    ifBranch.data.push(itemData);
  } else {
    console.log(11111111111, '----ifBranchelse', ifBranchCode)
    ifBranchCode.split(item.test.operator).forEach(myItem => {
      let itemData: any = {
        conditionType: 1,
        children: []
      }
      
      console.log('---item3333',myItem);
      myItem = myItem.replace(/\s+/g, '');

      if(myItem.indexOf('&&') > -1) {
        itemData.conditionType = 1;
        
        myItem.split('&&').forEach(childItem => {
          console.log('-----astFn(childItem)[0]:', astFn(childItem)[0]);
          let childrenData = conditionChildrenDataFn(astFn(childItem)[0]);

          itemData.children.push(childrenData);
        })
      } else if(myItem.indexOf('||') > -1) {
        itemData.conditionType = 2;
        myItem = myItem.replace(/^\(|\)$/g, '');
        myItem.split('||').forEach(childItem => {
          console.log('-----astFn(childItem)[0]:', childItem, astFn(childItem)[0]);
          let childrenData = conditionChildrenDataFn(astFn(childItem)[0]);

          itemData.children.push(childrenData);
        })
      } else {
        // 就只有一个
        itemData.conditionType = 1;
        let childrenData = conditionChildrenDataFn(astFn(myItem)[0]);

        itemData.children.push(childrenData);
      }
      console.log('----itemData------11111', itemData)
      ifBranch.data.push(itemData);
    })
  }
  
  return ifBranch;
}
// 深层嵌套转化key value
export  const formatObj = (arr: any) => {
  let obj: any = {};
  console.log('-----arrformatObj', arr);
  if(arr) {
    arr.forEach((item: any) => {
      let value: any;
      if(item.value.type === 'ObjectExpression') {
        console.log('----ObjectExpression',item.key, item.value)
        value = formatObj(item.value.properties);
      } else if(item.value.type === 'MemberExpression') {
        console.log('----MemberExpressionitem',item.key, item.value)
        if(item.value.object.type === 'MemberExpression') {
          value = `${item.value.object.object.name}.${item.value.object.property.name}.${item.value.property.name}`
        } else 
        value = `${item.value.object.name}.${item.value.property.name}`;
      } else if(item.value.type === 'UnaryExpression') { 
        value = Number(`${item.value.operator}${item.value.argument.raw}`)
      } else if(item.value.type === 'ArrayExpression') {
        console.log('----ArrayExpression',item.key, item.value);
        let childArr: any[] = [];
        item.value.elements.forEach((child: any) => {
          if(child?.type === 'Literal' && (typeof child?.value === 'string' || typeof child?.value === 'number')){
            return childArr.push(child.value)
          }
          childArr.push(formatObj(child.properties));
        })
        value = childArr;
      } else if(item.value.type === 'ArrowFunctionExpression') {
        console.log('-----function', item, item.value, generatedFn(item.value))
        const bodyData = item.value?.body;

        switch (bodyData?.type) {
          case 'MemberExpression':
            // value = `${bodyData.object?.object?.object?.name}.${bodyData.object?.object?.property?.name}.${bodyData.object?.property?.name}.${bodyData?.property?.name}`;
            value = {
              obj: `${bodyData.object?.object?.object?.name}.${bodyData.object?.object?.property?.name}.${bodyData.object?.property?.name}`,
              key: !isNaN(bodyData?.property?.value) ? bodyData?.property?.value : bodyData?.property?.name,
              code: generatedFn(bodyData)
            }
            break;
          case 'Literal':   // 固定值
            value = {
              obj: '',
              key: bodyData.value,
              code: generatedFn(bodyData)
            }
            break;
          case 'Identifier':    // 局部变量
            if(item.key?.name === 'onClick' || item.key?.name === 'listener') {
              value = bodyData.name;
            } else {
              value = {
                obj: bodyData.name,
                key: bodyData.name,
                code: generatedFn(bodyData)
              }
            }
            break;
          case 'TemplateLiteral':{
            value = {
              bodyType: bodyData.type,
              myArrowFunctionReturnType:'string',
              code: generatedFn(bodyData)
            }
            break;
          }
          case 'BinaryExpression':   //公式
            value = generatedFn(bodyData);
            break;
          case 'AssignmentExpression':  // 等于
            value = generatedFn(bodyData.left);
            break;
          case 'LogicalExpression':   // 条件
            value = generatedFn(bodyData);
            break;
          case 'BlockStatement':
            value = generatedFn(bodyData);
            break;
          default:
            value = generatedFn(item.value);
            break;
        }
      } else if(item.value.type === 'TemplateLiteral') {
        let str = generatedFn(item.value);
        str.startsWith('`') && (str = str.slice(1, -1).replaceAll('\\\\','\\').replaceAll('\\`','`'))
        console.log('-------template', str)
        value = str
      } else {
        // console.log('-----else',item.key, item.value)
        value = ('value' in (item.value)) ? item.value.value : item.value.name
      }
      obj[item.key.name] = value;
    })
    console.log('-----formatObj', obj)
    return obj;
  }
  return {};
}

// 抽象语法树转化成对象
export const astToObjFn = (ast: any) => {
  let newList = [];
  try {
    // const newAstList = _.cloneDeep(ast);
    const newAstList = JSON.parse(JSON.stringify(ast));
    newList = newAstList.map((item: any) => {
      console.log('----抽象语法树转化成对象', item);
      // xxx.xxx 代码解析 例: win.xxxx() 或者console.log(111)
      if(item.type === 'ExpressionStatement') {
        let expression = item.expression;

        if(expression.type === 'AssignmentExpression') {
          // 表达式：test = ****;
          let inputString = generatedFn(item).replace(';', '');
          console.log('--------开始地方', inputString);
          let leftParts = formatObjItem(inputString.split('=')[0]);
          console.log('------leftParts 变量：', leftParts);
          if(expression.right.type === 'AwaitExpression') {
            let astArgument = expression.right?.argument;
            let astProperty = astArgument?.callee?.property;
            let thatArguments: any = formatObj(astArgument?.arguments[0].properties);
            console.log('------astArgument', astArgument)
            console.log('---myArguments:', thatArguments);
            
            // 处理随机函数和获取数值
            if(astProperty.name === 'getServerTime') {
              let { timeType }: any = thatArguments;
              let timeTypeName = '';
             
              switch (timeType?.split('.')[1]) {
                case 'stamp':
                  timeTypeName = text.popupText95
                  break;
                case 'year':
                  timeTypeName = text.popupText96
                  break;
                case 'month':
                  timeTypeName = text.popupText97
                  break;
                case 'week':
                  timeTypeName = text.popupText98
                  break;
                case 'day':
                  timeTypeName = text.popupText99
                  break;
                case 'hour':
                  timeTypeName = text.popupText100
                  break;
                case 'minute':
                  timeTypeName = text.popupText101
                  break;
                case 'second':
                  timeTypeName = text.popupText102
                  break;
              }
              return {
                key: createUuid(),
                myType: astProperty.name,
                handleType: astProperty.name,
                ...thatArguments,
                ...leftParts,
                valueType: timeType?.split('.')[1] || '',
                name: `@${leftParts.typeKey}=${timeTypeName}`,
                loc: convertLocToObject(item.loc)
              };
            }
            if(astProperty.name === 'random') {
              let obj = {
                ...FunOperationDefaultData,
                ...leftParts,
                // name: `@${leftParts.typeKey}=${text.random}(${thatArguments.min},${thatArguments.max})`,
                key: createUuid(),
                name: '',
                minValue: thatArguments.min,
                maxValue: thatArguments.max,
                loc: convertLocToObject(item.loc)
              }
              console.log('-----random', obj)
              return obj;
            }
          } else if(expression.right.type === 'CallExpression') {
            let inputString = generatedFn(item).replace(';', '');
            if(inputString.indexOf('Math.max') > -1 || inputString.indexOf('Math.min') > -1) {
              let formatVarObj = formatVar(inputString.split('=')[0]);
              let match = inputString.match(/\(([^)]+)\)/);
              let arr: any[] = [];
              if(match && match[1]) {
                arr = match[1].split(',');
              }
              
              let newList = arr.map(item => {
                let obj = {
                  type: 3,
                  typeGroup: '',
                  typeKey: '',
                  varTypeName: ''
                }
                if(!isNaN(Number(item))) {
                  obj.type = 3;
                  obj.typeKey = item;
                } else if(item.indexOf(arrTypeArr[0]) > -1 || item.indexOf(arrTypeArr[1]) > -1){
                  obj = formatArr(item);
                } else {
                  obj = formatVar(item);
                }
                return obj;
              })
              const myType = inputString.indexOf('Math.max') > -1 ? 'countMax' : 'countMin';
              // const codeText = myType === 'countMax' ? text.popupText83 : text.popupText84;
              let obj = {
                ...FunOperationDefaultData,
                ...formatVarObj,
                key: createUuid(),
                myType: myType,
                handleType: myType,
                // name: `@${formatVarObj.typeKey}=${codeText}(${arr})`,
                name: '',
                countArr: newList,
                loc: convertLocToObject(item.loc)
              }
              console.log(obj)
              return obj;
            }
          } else {
            console.log('----变量运算', inputString);
            let obj = operationAnalysis(item.expression);
            
            console.log('---obj', obj);
            return {
              myType: 'BinaryExpression',
              key: createUuid(),
              name: '',
              data: obj,
              loc: convertLocToObject(item.loc)
            };
          }
        }
        // 调用函数 异步
        let node = expression?.argument || expression;

        if(node.callee?.type === 'Identifier') {
          // 调用函数 同步
          return {
            myType: 'handleFunction',
            key: createUuid(),
            name: node.callee.name,
            handleType: expression.argument ? 1 : 2,
            params: node.arguments.map((item: { value: number; }) => {
              return {
                value: item.value,
                type: isNaN(item.value) ? 2 : 1
              }
            }),
            loc: convertLocToObject(item.loc)
          }
        }

        // 方法没有入参  未处理表达式
        if(node.arguments?.length === 0) {
          const funName = node.callee.property.name;
          return {
            key: createUuid(),
            myType: funName,
            name: '',
            code: generatedFn(item),
            loc: convertLocToObject(item.loc)
          }
        }
        // console.log 解析
        if(node.callee?.object?.name === 'console' && node.callee?.property?.name === 'log') {
          return {
            myType: 'console.log',
            key: createUuid(),
            name: '',
            code: generatedFn(item),
            loc: convertLocToObject(item.loc)
          }
        }

        if(node?.arguments?.length > 0) {
          let arr: any = node?.arguments[0]?.properties;   // 入参
          let obj: any = formatObj(arr);

          if(node.callee?.property?.name === 'ui_createCom') {
            // 层、按钮、图片、文本框
            obj.myType = obj.tab?.com_type?.split('.')[1]
          } else {
            // 获取的是 win.xxxx  xxxx这个属性
            obj.myType = node.callee.property?.name || node.callee.name;
          }
          obj.key = createUuid();
          obj.code = generatedFn(item);
          obj.loc = convertLocToObject(item.loc);
          obj.myIsAwait = expression.type === 'AwaitExpression'
          return obj
        } else {
          // 未知
          return {
            myType: 'unknown',
            key: createUuid(),
            name: '',
            code: generatedFn(item),
            loc: convertLocToObject(item.loc)
          }
        }
      } else if(item.type === 'VariableDeclaration') {
        const itemData = item.declarations[0];
        let obj: AddPartVarData = {
          key: createUuid(),
          myType: 'VariableDeclaration',
          name: itemData.id.name,
          type: !isNaN(itemData.init.value) ? 1 : 2,
          value: itemData.init.value
        };

        return {
          ...obj,
          loc: convertLocToObject(item.loc)
        };
      } else if(item.type === 'IfStatement') {
        let newIfBranch = ifBranchTransformFn(item);
        let res = findAlternatesCount(item);
        let elIfBranch: any[] = res.elIfBranch.map(item => {
          item.children = item.children && item.children.length > 0 ? astToObjFn(item.children) : [];
          return item;
        });
        let elseBranch: any = {
          key: createUuid(),
          data: res.elseBranch.data,
          children: res.elseBranch.children && res.elseBranch.children.length > 0 ? astToObjFn(res.elseBranch.children) : [],
          code: ''
        };
        console.log('-----elIfBranch: ', elIfBranch, '----elseBranch', elseBranch);

        //elseif
        elIfBranch = elIfBranch.map(myItem => {
          console.log('----elIfBranch.map', myItem)
          let elIfBranchItem = generatedFn(myItem.ast);
          console.log('---elIfBranchItem', elIfBranchItem)
          if(myItem.ast.operator !== '&&' && myItem.ast.operator !== '||') {
            let itemData: any = {
              conditionType: 1,
              children: []
            }
            let childrenData = conditionChildrenDataFn(astFn(elIfBranchItem)[0]);
            // console.log('----childrenData', childrenData);
            itemData.children.push(childrenData);
            myItem.data.push(itemData);
          } else {
            elIfBranchItem.split(myItem.ast.operator).forEach(myChildItem => {
              let itemData: any = {
                conditionType: 1,
                children: []
              }
              myChildItem = myChildItem.replace(/\s+/g, '');
              console.log('----elIfBranchItem.split.myChildItem', myChildItem)
              if(myChildItem.indexOf('&&') > -1) {
                itemData.conditionType = 1;
                myChildItem = myChildItem.replace(/^\(|\)$/g, '');
                myChildItem.split('&&').forEach(childItem => {
                  let childrenData = conditionChildrenDataFn(astFn(childItem)[0]);
  
                  itemData.children.push(childrenData);
                })
              } else if(myChildItem.indexOf('||') > -1) {
                itemData.conditionType = 2;
                myChildItem = myChildItem.replace(/^\(|\)$/g, '');
                myChildItem.split('||').forEach(childItem => {
                  let childrenData = conditionChildrenDataFn(astFn(childItem)[0]);
  
                  itemData.children.push(childrenData);
                })
              } else {
                // 就只有一个
                itemData.conditionType = 1;
                let childrenData = conditionChildrenDataFn(astFn(myChildItem)[0]);
  
                itemData.children.push(childrenData);
              }
              myItem.data.push(itemData);
            })
          }
          myItem.btnText = elIfBranchItem;
          // myItem.data.push(itemData);
          // myItem.ast = '';
          return myItem
        })
        
        return {
          key: createUuid(),
          myType: 'condition',
          name: 'condition',
          ifBranch: newIfBranch,
          elIfBranch,
          elseBranch,
          loc: convertLocToObject(item.loc)
        };
      } else if(item.type === 'FunctionDeclaration') {
        let obj: FunctionData = {
          myType: 'function',
          key: createUuid(),
          children: item.body.body.length > 0 ? astToObjFn(item.body.body) : [],
          params: [],
          name: item.id.name,
        }

        if(item.params.length > 0) {
          item.params.forEach((param: any) => {
            obj.params.push({
              key: param.left?.name || param.name,
              value: param.right?.value || param.right?.value === 0 ? param.right?.value : '',
              type: isNaN(param.right?.value) ? 2 : 1
            })
          })
        }

        return {
          ...obj,
          loc: convertLocToObject(item.loc)
        };
      } else if(item.type === 'WhileStatement') {
        console.log('------item: ', item);
        const newIfBranch = ifBranchTransformFn(item);
        console.log('----newIfBranch:', newIfBranch);
        return {
          myType: 'WhileStatement',
          name: 'WhileStatement',
          key: createUuid(),
          ifBranch: newIfBranch,
          loc: convertLocToObject(item.loc)
        }
      } else if(item.type === 'Comment') {
        return {
          myType: item.type,
          key: createUuid(),
          value: item.value.replace(/^\n+|\n+$/g, ''),
          loc: convertLocToObject(item.loc)
        }
      } else {
        return {
          myType: item.type || generatedFn(item),
          name: '',
          key: createUuid(),
          code: generatedFn(item),
          loc: convertLocToObject(item.loc)
        };
      }
    })
  } catch (error: any) {
    console.error('----ast to obj', error);
    // message.error(text.message12);
  }
  
  console.log('---newList---',11111111111, newList);
  return newList
}

/**cocos代码转换事件流对象 */
export const getEventsList=(str:string)=>{
  return astToObjFn(astFn(str))
}

/**粒子效果名 */
export const particleEffectName = {
  main: 'ParticleType',
  rain: 'Rain',
  snow: 'Snow',
  wind: 'Wind',
  fire: 'Fire'
} as const

const convertLocToObject = (loc: { start: { line: any; column: any; }; end: { line: any; column: any; }; }) => {
  if(!loc) return '';
  return {
    start: {
      line: loc?.start?.line || 0,
      column: loc?.start?.column || 0
    },
    end: {
      line: loc?.end?.line || 0,
      column: loc?.end?.column || 0
    }
  };
};

/**获取文本框label.string返回的内容 */
export const getRichTextLabelStringText = (data: any) => {
  if (typeof data === 'string') {
    return data
  }
  if (data?.myArrowFunctionReturnType === 'string') {
    if (data.bodyType === 'TemplateLiteral') {
      return data.code.slice(1, data.code.length - 1).replaceAll('\\\\', '\\').replaceAll('\\`', '`').replaceAll('\\n', '\n')
    }
  }
  if (data?.obj === '' && typeof data?.code === 'string' && typeof data?.key === 'string'  && (data?.code[0] === '"' || data?.code[0] === "'") && data.code[0] === data.code[data.code.length - 1]) {
    return data.key
  }
  return ''
}

/**获取文本框代码label.string的代码 */
export const getRichTextLabelStringCode = (data: any) => {
  // console.log('richtext.label.string', data, getRichTextLabelStringText(data))
  if (typeof data === 'string') {
    return `()=>${getCodeString(data)}`
  }
  if (data?.myArrowFunctionReturnType === 'string') {
    if (data.bodyType === 'TemplateLiteral') {
      return `()=>${data.code}`
    }
  }
  if (data?.obj === '' && typeof data?.code === 'string' && typeof data?.key === 'string' && (data?.code[0] === '"' || data?.code[0] === "'") && data.code[0] === data.code[data.code.length - 1]) {
    return `()=>${getCodeString(data.key)}`
  }
  return '()=>``'
}

export {
  getURLParams,
  insertUniqueName,
  isNotEmptyObject,
  myClone,
  isMacOS,
  contains,
  isMyTypeComponent,
  filterTopLevelContainedElements,
  operationAnalysis,
  formatVar,
  formatArr,
  formatObjItem,
  initVarOrArr,
  createUuid,
  astFn,
  generatedFn,
  conditionChildrenDataFn,
  findAlternatesCount,
  searchObjectByKey,
  allTransFromCodeFn,
  updateEventList,
  tagFormatArr,
  formatCssStyle,
  findPath,
  stylesFormatTag,
  findResourceById,
  formatTime,
  getNameArrFn,
  getObjNameFn,
  findParentNodeByKey,
  getCookie,
  findElementsUntilKey,
  insertText,
  getTagContent,
  deepMerge,
  firstFindElementsUntilKey,
  increaseImageWidth,
  increaseImageHeight,
  filterByKey,
  initPreviewList,
  findFirstFilePath,
  findElementPath,
  findTreeNodePath,
  findNodeByKey,
  findConditionParentNode,
  hasChildrenKeys,
  replaceAllPlaceholders,
  formatNumberToW,
  convertLocToObject,
  getVerticalTextAlignCss,
  updateNestedField,
  readImageDimensions,
  flattenTree,
  getAllChildren,
  isSelectNodeFn,
  formatDialogList,
  takeUpModal,
  isTakeUpModal,
  getLabelTextFn,
  strReplaceAllPlaceholders
}