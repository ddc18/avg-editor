import { LanguageContext } from "@/app/context/languageContext";
import { astFn, conditionChildrenDataFn, initVarOrArr } from "@/common";
import { operatorOptions } from "@/common/config";
import { WhileDefaultData, optionDefaultData } from "@/common/defaultData";
import { BranchData, ConditionChildrenData, IfData, ModalProps, OptionsIfData } from "@/types/modalType";
import { message } from "antd";
import { EditorState } from "draft-js";
import { memo, useContext, useEffect, useState } from "react";
import SetConditionModal from "../modulePopup/commonModal/SetConditionModal";

interface SetConditionModalByInputCodeProps extends Pick<ModalProps, 'onCancel'> {
    partVarOptions: any[];
    code: string;
    // eslint-disable-next-line no-unused-vars
    onOk: (code: string) => void;
}
const SetConditionModalByCode = (props: SetConditionModalByInputCodeProps) => {
    const text = useContext(LanguageContext);
    const { onCancel, onOk, partVarOptions, code } = props
    const [isModalSetConditionFlag, setIsModalSetConditionFlag] = useState(false);
    const [optionsData, setOptionsData] = useState({
        ...optionDefaultData,
        draggableFlag: false,
        editorState: EditorState.createEmpty(),
        ifBranch: {
            ...WhileDefaultData.ifBranch
        } as OptionsIfData
    });
    useEffect(() => {
        if (code) {
            try {
                //条件转化
                let ifBranch: OptionsIfData = {
                    // ...WhileDefaultData.ifBranch,
                    key: '',
                    code,
                    conditionType: 1,
                    btnText: '',
                    children: [],
                    data: []
                };
                let ifAst = code ? astFn(code)[0] : '';
                // console.log('----ifAst123:', ifAst);
                // return
                if (ifAst) {
                    if (ifAst.expression?.operator !== '&&' && ifAst.expression?.operator !== '||') {
                        let itemData: IfData = {
                            conditionType: 1,
                            children: []
                        }
                        itemData.conditionType = 1;
                        let childrenData: ConditionChildrenData = conditionChildrenDataFn(ifAst);

                        itemData.children.push(childrenData);
                        // console.log('------只有一个条件：', itemData)
                        ifBranch.data.push(itemData);
                    }
                    else {
                        code.split(`)${ifAst.expression?.operator}(`).forEach(myItem => {
                            ifBranch.conditionType = ifAst.expression?.operator === '&&' ? 1 : 2;
                            let itemData: IfData = {
                                conditionType: 1,
                                children: []
                            }

                            // console.log('---item3333', myItem);
                            myItem = myItem.replace(/[\s()]+/g, '');

                            if (myItem.indexOf('&&') > -1) {
                                itemData.conditionType = 1;

                                myItem.split('&&').forEach(childItem => {
                                    // console.log('-----astFn(childItem)[0]:', astFn(childItem)[0]);
                                    let childrenData: ConditionChildrenData = conditionChildrenDataFn(astFn(childItem)[0]);

                                    itemData.children.push(childrenData);
                                })
                            } else if (myItem.indexOf('||') > -1) {
                                itemData.conditionType = 2;
                                myItem = myItem.replace(/^\(|\)$/g, '');
                                myItem.split('||').forEach(childItem => {
                                    // console.log('-----astFn(childItem)[0]:', childItem, astFn(childItem)[0]);
                                    let childrenData: ConditionChildrenData = conditionChildrenDataFn(astFn(childItem)[0]);

                                    itemData.children.push(childrenData);
                                })
                            } else {
                                // 就只有一个
                                itemData.conditionType = 1;
                                let childrenData: ConditionChildrenData = conditionChildrenDataFn(astFn(myItem)[0]);

                                itemData.children.push(childrenData);
                            }
                            // console.log('----itemData------11111', itemData)
                            ifBranch.data.push(itemData);
                        })
                    }
                }
                // console.log('结果获取', ifBranch)
                setOptionsData(old => ({ ...old, ifBranch, node: { ...old.node, active_condition: { ...old.node.active_condition, condition: code } } }))
            } catch (e) {
                console.error(e)
                message.error(text.popupText293)
            }
        }
        setIsModalSetConditionFlag(true)
    }, [code, text.popupText293])
    const handleSetConditionOk = (data: BranchData) => {
        // console.log('----ok data', data);
        let arr: string[] = [];
        const joinType = data.conditionType === 1 ? '&&' : '||';
        data.data.forEach(item => {
            const itemArr: string[] = [];
            const itemJoinType = item.conditionType === 1 ? '&&' : '||';

            item.children.forEach(childItem => {
                const itemOperator = operatorOptions.find(findItem => findItem.value === childItem.operator);
                const leftText = initVarOrArr({ type: childItem.leftType, varTypeName: childItem.leftVarTypeName, typeGroup: childItem.leftTypeGroup, typeKey: childItem.leftTypeKey });
                const rightText = initVarOrArr({ type: childItem.rightType, varTypeName: childItem.rightVarTypeName, typeGroup: childItem.rightTypeGroup, typeKey: childItem.rightTypeKey });

                itemArr.push(`${leftText}${itemOperator?.text}${rightText}`);
            })
            arr.push(`(${itemArr.join(itemJoinType)})`);
        })
        data.btnText = `${arr.join(joinType)}`;
        // console.log('-------data', data);
        // setMyData(old => ({ ...old, node: { ...old.node, active_condition: { condition: data.btnText } } }))

        const newOptionsData = {
            ...optionsData,
            node: {
                ...optionsData.node,
                active_condition: { condition_func: data.btnText }
            },
            ifBranch: data as any
        }
        // console.log('------选择', newOptionsData);
        setOptionsData(newOptionsData);
        onOk(data.btnText)
    };
    if (isModalSetConditionFlag) return <SetConditionModal flag={-1} partVarOptions={partVarOptions} open={isModalSetConditionFlag} data={optionsData} onOk={handleSetConditionOk} onCancel={() => { onCancel() }} />
    return null
}

export default memo(SetConditionModalByCode)