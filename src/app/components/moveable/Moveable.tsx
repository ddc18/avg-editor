import Moveable from 'react-moveable';

export default function MyMoveable(props: any) {
  const { children } = props;

  const onDragEnd = (e: any) => {
    console.log('----onDragEnd.e:', e);
    e.target.style.transform = e.transform;
  }
  const onResizeEnd = (e: any) => {
    console.log('----onResizeEnd.e:', e);
    e.target.style.width = `${e.width}px`;
    e.target.style.height = `${e.height}px`;
    e.target.style.transform = e.drag.transform;
  }
  const onRotateEnd = (e: any) => {
    console.log('----onRotateEnd.e:', e);
    e.target.style.transform = e.drag.transform;
  }

  return (
    <>
      <div className="target">
        {children}
      </div>
      <Moveable
        target={'.target'}
        draggable={true}
        rotatable={true}
        resizable={true}
        useResizeObserver={true}
        onDragEnd={onDragEnd}
        onResizeEnd={onResizeEnd}
        onRotateEnd={onRotateEnd}
      ></Moveable>
    </>
  )
}