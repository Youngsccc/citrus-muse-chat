import React from 'react';
import ReactDOM from 'react-dom';
import './main.less';

function DemoApp(): JSX.Element {
  return (
    <main className="demo-app">
      <h2>Component Debug Demo</h2>
    </main>
  );
}

ReactDOM.render(<DemoApp />, document.getElementById('root'));
