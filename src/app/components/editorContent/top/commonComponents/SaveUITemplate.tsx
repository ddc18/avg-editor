import style from '../page.module.scss';
import { useContext, useState } from 'react';
import { Modal, Input, Button, Tabs, Space, message } from 'antd';
import { InfoCircleFilled } from '@ant-design/icons';
import type { SaveUITemProps } from '@/types/topType';
import { LanguageContext } from '@/app/context/languageContext';
import SelectMaterialModal from '../SelectMaterialModal';
import { createTemplateApi } from '@/app/api/game';
import { useBoolean } from 'ahooks';
import { useModalContext } from '@/app/context/modalHooksContext';

function SaveUITemplate(props: SaveUITemProps) {
  const { modal } = useModalContext()
  const { isModalSaveUITemplateFlag, onOk, onCancel } = props;
  const text = useContext(LanguageContext);
  const [isModalSelectMaterialFlag, setIsModalSelectMaterialFlag] = useState(false);
  const [loading, { setTrue, setFalse }] = useBoolean()
  const [name, setName] = useState('')
  // 选择素材弹窗操作
  const showSelectMaterialModal = () => {
    setIsModalSelectMaterialFlag(true);
  }
  const handleSelectMaterialOk = () => {
    setIsModalSelectMaterialFlag(false);
  };
  const handleSelectMaterialCancel = () => {
    setIsModalSelectMaterialFlag(false);
  };

  const okFn = async () => {
    if (loading) return
    if (!name) return message.error(text.popupText289)
    setTrue()
    try {
      const res = await createTemplateApi(name)
      onOk()
      modal.success({
        centered: true,
        title: text.message4,
        content: <Space>{text.popupText288}<b>{res.data}</b></Space>,
        okText: text.confirm
      });
    } catch (e) { console.error(e) }
    setFalse()
  }

  // 当前UI存为模板tab
  const selectMaterialTabs = [
    {
      label: text.configTab4Item3,
      key: '1',
      children: <div>11
      </div>
    },
    {
      label: text.configTab4Item4,
      key: '2',
      children: <div>222</div>
    },
    {
      label: text.dialogs,
      key: '3',
      children: <div>3333</div>
    },
    {
      label: text.config,
      key: '4',
      children: <div>4444</div>
    },
    {
      label: text.plot,
      key: '5',
      children: <div>5555</div>
    },
  ];
  return (
    <>
      <Modal
        okText={text.confirm}
        cancelText={text.cancel}
        open={isModalSaveUITemplateFlag}
        onOk={okFn}
        okButtonProps={{ loading }}
        onCancel={() => { !loading && onCancel() }}
        centered
        title={text.UIDemoBtn2}
        width={500}
      >
        <div className={`${style.saveUITemplateModal}`}>
          <i className={style.icon}>*</i>{text.UIDemoBtn3}<Input className={`${style.templateInput} inlineBlock`} value={name} onChange={(e) => setName(e.target.value.trim())} />
          <div style={{ display: 'none' }}>
            <p className={style.desc}>
              <span className={style.infoIcon}><InfoCircleFilled /></span>
              <span className={style.descText}>{text.UIDemoDesc1}</span>
            </p>
            <div className={style.item}>
              <p><i className={style.icon}>*</i>{text.UIDemoBtn5}: </p>
              <Button className={style.selectMaterialBtn} onClick={showSelectMaterialModal}>{text.UIDemoBtn4}</Button>
            </div>
            <Tabs
              defaultActiveKey='1'
              items={selectMaterialTabs}
            >
            </Tabs>
          </div>
        </div>
      </Modal>
      {isModalSelectMaterialFlag && <SelectMaterialModal open={isModalSelectMaterialFlag} onOk={handleSelectMaterialOk} onCancel={handleSelectMaterialCancel} />}
    </>

  )
}

export default SaveUITemplate