import React from 'react';

const Header = ({ ipAddress = "169.xx.xx.xx" }) => {
  return (
    <div className="header-section">
      {/* 标题和矩形框组合块 */}
      <div className="title-rect-block">
        {/* 矩形元素 */}
        <div className="rect-element">
          {/* 标题文字 */}
          <div className="title-text">
            {ipAddress} - 主楼服务器模拟电平监控
          </div>
        </div>
      </div>
      {/* VIVID - AES67 文字 */}
      <div className="vivid-text">VIVID - AES67</div>
    </div>
  );
};

export default Header;
