import style from '../../page.module.scss';
import { CSSProperties, useContext, useMemo, useReducer, useEffect } from 'react';
import { Modal, Form, Flex, Input, message, Select } from 'antd';
import { LanguageContext } from "@/app/context/languageContext";
import { useAppSelector } from '@/lib/hooks';
import { CreateShapeData, CreateShapeProps } from '@/types/modalType';
import { CreateShapeDefaultData } from '@/common/defaultData';
import { updateNestedField, isNotEmptyObject, createUuid } from '@/common';
import { shapeOptions } from '@/common/config';
import AppInputNumber from '@/app/components/appInputNumber';

const initialState = {...CreateShapeDefaultData};
function reducer(state: CreateShapeData, action: any): CreateShapeData {
  switch (action.type) {
    case "SET_FIELD": {
      const { field, value } = action;
      return {
        ...state,
        [field]: value,
      };
    }
    case "SET_NESTED_FIELD": {
      const { path, value } = action;
      
      return updateNestedField(state, path, value);
    }
    case "SET_ALL_FIELDS":
      return {
        ...CreateShapeDefaultData,
        ...state,
        ...action.payload,
      };
    default:
      throw new Error("Unhandled action type");
  }
}
const fillRgba = 'rgba(255, 150, 150,0.7)';

const CreateShapeModal = (props: CreateShapeProps<CreateShapeData>) => {
  const { data, open, onOk, onCancel, bodyArr } = props;
  const text = useContext(LanguageContext);
  const [myData, myDataDispatch] = useReducer(reducer, initialState);

  const gameSize = useAppSelector((state)=>state.info.gameSize);
  const scale = useMemo<number>(()=>{
    let isHorizontalMode = true
    if(gameSize.width>=gameSize.height){
      isHorizontalMode = 640/gameSize.width*gameSize.height <= 360
    }else{
      isHorizontalMode = 360/gameSize.height*gameSize.width > 640
    }
    return isHorizontalMode ? 640/gameSize.width : 360/gameSize.height
  },[gameSize]);

  const previewBoxX = useMemo(() => {
    return gameSize.width * 0.5 - myData.width * 0.25;
  }, [gameSize.width, myData.width]);
  const previewBoxY = useMemo(() => {
    return gameSize.height * 0.5 - myData.height * 0.25;
  }, [gameSize.height, myData.height]);

  useEffect(() => {
    if (data && isNotEmptyObject(data) && data.key) {
      myDataDispatch({ type: "SET_ALL_FIELDS", payload: data });
    } else {
      myDataDispatch({ type: "SET_ALL_FIELDS", payload: {
        ...CreateShapeDefaultData,
        key: createUuid(),
        tab: { name: data.tab?.name || CreateShapeDefaultData.tab.name },
        start: { x: gameSize.width*0.5-100, y: gameSize.height*0.5 },
        end: { x: gameSize.width*0.5+100, y: gameSize.height*0.5 },
      } });
    }
  } , [data]);

  function transformY(y: number): number {
    return gameSize.height - y;
  }

  const handleChange = (field: string | string[], value: any) => {
    if (Array.isArray(field)) {
      // 处理嵌套字段
      myDataDispatch({ type: "SET_NESTED_FIELD", path: field, value });
    } else {
      // 处理顶级字段
      myDataDispatch({ type: "SET_FIELD", field, value });
    }
  };

  const onMyOk = () => {
    if(!myData.tab.name) {
      message.error(text.message16);
      return false;
    }
    onOk(myData);
  }

  return (
    <Modal
        okText={text.confirm}
        cancelText={text.cancel}
        open={open}
        onOk={onMyOk}
        onCancel={onCancel}
        title={text.highText4}
        centered
        width={1048}
        maskClosable={false}
    >
      <Form labelCol={{span: 5}}>
        <Flex className={`${style.modalContent} ${style.flexContent} ${style.createShapeContent}`}>
          <div className={style.left}>
            <div className={style.previewContainer}>
              <div className={style.previewContent} style={{'--previewBox-scale':scale}as CSSProperties}>
                <svg width='100%' height='100%'>
                  {
                    myData.type === 'circle'
                    && <circle cx={gameSize.width*0.5} cy={gameSize.height*0.5} r={myData.radius} fill={fillRgba}></circle>
                  }
                  {
                    myData.type === 'box'
                    && <rect width={myData.width} height={myData.height} x={previewBoxX} y={previewBoxY} fill={fillRgba}></rect>
                  }
                  {
                    myData.type === 'segment'
                    && <line x1={myData.start.x} y1={transformY(myData.start.y)} x2={myData.end.x} y2={transformY(myData.end.y)} stroke={fillRgba} strokeWidth={myData.radius}></line>  
                  }
                </svg>
              </div>
            </div>

            <div>
              <p className={style.subTitle}><span>{text.popupText4}</span></p>
              <Flex gap={10}>
                <Form.Item className='flexChild' label={text.popupText26} required>
                  <Input value={myData.tab.name} onChange={(e) => handleChange(['tab', 'name'], e.target.value)} maxLength={20}></Input>
                </Form.Item>
                <div className='flexChild'></div>
              </Flex>
              <Flex gap={10}>
                <Form.Item className='flexChild' label={text.highText17}>
                  <Select value={myData.type} onChange={(value) => handleChange('type', value)} options={shapeOptions}></Select>
                </Form.Item>
                {
                  myData.type === 'circle' || myData.type === 'segment'
                  ? <>
                    <Form.Item className='flexChild' label={text.highText18}>
                      <AppInputNumber value={myData.radius} onChange={(value) => handleChange('radius', value)} style={{width: '100%'}} min={1} max={1000000}></AppInputNumber>
                    </Form.Item>
                  </>
                  : <div className='flexChild'></div>
                }
              </Flex>
              {
                myData.type === 'box'
                && <Flex gap={10}>
                  <Form.Item className='flexChild' label={text.width}>
                    <AppInputNumber value={myData.width} onChange={(value) => handleChange('width', value)} style={{width: '100%'}} min={1} max={1000000}></AppInputNumber>
                  </Form.Item>
                  <Form.Item className='flexChild' label={text.height}>
                    <AppInputNumber value={myData.height} onChange={(value) => handleChange('height', value)} style={{width: '100%'}} min={1} max={1000000}></AppInputNumber>
                  </Form.Item>
                </Flex>
              }
              {
                myData.type === 'segment'
                && <Flex gap={10}>
                  <Form.Item label={text.highText34}>
                    <Flex gap={10}>
                      <AppInputNumber value={myData.start.x} onChange={(value) => handleChange(['start', 'x'], value)} style={{width: '100%'}} suffix='px' min={-100000} max={100000}></AppInputNumber>
                      <AppInputNumber value={myData.start.y} onChange={(value) => handleChange(['start','y'], value)} style={{width: '100%'}} suffix='px' min={-100000} max={100000}></AppInputNumber>
                    </Flex>
                    <Flex className={style.groupTip}>
                      <div className={`${style.tip}`}>X</div>
                      <div className={`${style.tip}`}>Y</div>
                    </Flex>
                  </Form.Item>
                  <Form.Item label={text.highText35}>
                    <Flex gap={10}>
                      <AppInputNumber value={myData.end.x} onChange={(value) => handleChange(['end', 'x'], value)} style={{width: '100%'}} suffix='px' min={-100000} max={100000}></AppInputNumber>
                      <AppInputNumber value={myData.end.y} onChange={(value) => handleChange(['end', 'y'], value)} style={{width: '100%'}} suffix='px' min={-100000} max={100000}></AppInputNumber>
                    </Flex>
                    <Flex className={style.groupTip}>
                      <div className={`${style.tip}`}>X</div>
                      <div className={`${style.tip}`}>Y</div>
                    </Flex>
                  </Form.Item> 
                </Flex>
              }
              <Flex gap={10}>
                <Form.Item className='flexChild' label={text.highText23}>
                  <Select value={myData.body} onChange={(value) => handleChange('body', value)} options={bodyArr}></Select>
                </Form.Item>
                {
                  myData.type === 'circle' || myData.type === 'box'
                  ? <Form.Item className='flexChild' label={text.highText29}>
                    <Flex gap={10}>
                      <AppInputNumber value={myData.offset.x} onChange={(value) => handleChange(['offset', 'x'], value)} style={{width: '100%'}} suffix='px' min={-100000} max={100000}></AppInputNumber>
                      <AppInputNumber value={myData.offset.y} onChange={(value) => handleChange(['offset', 'y'], value)} style={{width: '100%'}} suffix='px' min={-100000} max={100000}></AppInputNumber>
                    </Flex>
                    <Flex className={style.groupTip}>
                      <div className={`${style.tip}`}>X</div>
                      <div className={`${style.tip}`}>Y</div>
                    </Flex>
                  </Form.Item>
                  : <div className='flexChild'></div>
                }
              </Flex>
            </div>
          </div>
          <div className={style.right}>
            <p className={style.subTitle}><span>{text.highText24}</span></p>
            <Form.Item label={text.highText30}>
              <Input value={myData.collisionType} onChange={(e) => handleChange('collisionType', e.target.value)}></Input>
            </Form.Item>
            <Form.Item label={text.highText25}>
              <AppInputNumber value={myData.group} onChange={(value) => handleChange('group', value)} style={{width: '100%'}} min={0} max={100000}></AppInputNumber>
            </Form.Item>
            <Form.Item label={text.highText26}>
              <AppInputNumber value={myData.layer} onChange={(value) => handleChange('layer', value)} style={{width: '100%'}} min={0} max={100000}></AppInputNumber>
            </Form.Item>
            <Form.Item label={text.highText27}>
              <AppInputNumber value={myData.restitution} onChange={(value) => handleChange('restitution', value)} style={{width: '100%'}} precision={2} step={0.1} min={0} max={1}></AppInputNumber>
            </Form.Item>
            <Form.Item label={text.highText28}>
              <AppInputNumber value={myData.friction} onChange={(value) => handleChange('friction', value)} style={{width: '100%'}} precision={2} step={0.1} min={0} max={1}></AppInputNumber>
            </Form.Item>
          </div>
        </Flex>
        </Form>
    </Modal>
  );
};

export default CreateShapeModal;