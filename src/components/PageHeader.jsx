import React, { useEffect, useRef, useState } from 'react';

const PageHeader = ({ pageOrder, currentPath, onPageNavigation }) => {
  const [isScrollable, setIsScrollable] = useState(false);
  const [scrollPosition, setScrollPosition] = useState(0);
  const viewportRef = useRef(null);
  const trackRef = useRef(null);

  // Page navigation data
  const pages = [
    { id: '1', path: '/page/1', label: '主-鲁谷707-城楼-1-2' },
    { id: '2', path: '/page/2', label: '备-鲁谷707-城楼-1-2' },
    { id: '3', path: '/page/3', label: '主备-东华表-3' },
    { id: '4', path: '/page/4', label: '主备-86号-4' },
    { id: '5', path: '/page/5', label: '主备-西华表-5' }
  ];

  // Update scroll controls
  const updateScrollControls = () => {
    if (!viewportRef.current || !trackRef.current) return;
    
    const needsScroll = trackRef.current.scrollWidth > viewportRef.current.clientWidth + 1;
    setIsScrollable(needsScroll);
    
    if (!needsScroll) {
      viewportRef.current.scrollLeft = 0;
      setScrollPosition(0);
    }
  };

  // Handle scroll navigation
  const scrollByOne = (direction) => {
    if (!viewportRef.current || !trackRef.current) return;
    
    const firstBtn = trackRef.current.querySelector('.button');
    const step = firstBtn ? firstBtn.offsetWidth + 12 : 200;
    
    viewportRef.current.scrollBy({
      left: direction * step,
      behavior: 'smooth'
    });
    
    setTimeout(() => {
      setScrollPosition(viewportRef.current.scrollLeft);
      updateScrollControls();
    }, 300);
  };

  // Handle button click
  const handleButtonClick = (pageId) => {
    onPageNavigation(pageId);
  };

  // Check if button should be selected
  const isButtonSelected = (path) => {
    return currentPath === path;
  };

  // Update scroll controls on mount and resize
  useEffect(() => {
    const timer = setTimeout(updateScrollControls, 0);
    
    const handleResize = () => {
      setTimeout(updateScrollControls, 100);
    };
    
    window.addEventListener('resize', handleResize);
    
    return () => {
      clearTimeout(timer);
      window.removeEventListener('resize', handleResize);
    };
  }, []);

  return (
    <div className="header-section">
      <div className="title-rect-block">
        <div className={`rect-element ${isScrollable ? 'has-scroll' : ''}`}>
          {isScrollable && (
            <button
              className="scroll-btn prev"
              aria-label="prev"
              disabled={scrollPosition <= 0}
              onClick={() => scrollByOne(-1)}
            >
              «
            </button>
          )}
          
          <div className="buttons-viewport" ref={viewportRef}>
            <div className="button-track" ref={trackRef}>
              {pages.map((page) => (
                <input
                  key={page.id}
                  type="button"
                  className={`button ${isButtonSelected(page.path) ? 'selected' : ''}`}
                  value={page.label}
                  onClick={() => handleButtonClick(page.id)}
                />
              ))}
            </div>
          </div>
          
          {isScrollable && (
            <button
              className="scroll-btn next"
              aria-label="next"
              disabled={viewportRef.current && 
                (scrollPosition + viewportRef.current.clientWidth >= trackRef.current?.scrollWidth - 1)}
              onClick={() => scrollByOne(1)}
            >
              »
            </button>
          )}
        </div>
      </div>
      
      <div className="header-right-section">
        <div className="vivid-text">AES67 - 翻译电平表监控</div>
      </div>
    </div>
  );
};

export default PageHeader;
