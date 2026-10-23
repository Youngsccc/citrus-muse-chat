import React from 'react';
import ReactDOM from 'react-dom';
import ChatDemo from './ChatDemo';
import './main.less';

function DemoApp(): JSX.Element {
  return (
    <main className="demo-app">
      {' '}
      <div className="demo-chat-wrapper">
        {' '}
        <ChatDemo />{' '}
      </div>{' '}
    </main>
  );
}

ReactDOM.render(<DemoApp />, document.getElementById('root'));
