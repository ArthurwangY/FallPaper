<script setup lang="ts">
/**
 * 主应用组件
 * 整个应用的根组件，负责整体布局
 */

import Spreadsheet from './components/spreadSheet/spreadSheet.vue'
import Toolbar from './components/toolBar/toolBar.vue'
</script>

<!-- ============ 模板（HTML 结构）============ -->
<template>
  <div class="app">
    <!-- 顶部标题栏 -->
    <header class="app-header">
      <h1>FallPaper</h1>
    </header>
    
    <!-- 主体内容 -->
    <div class="app-body">
      <!-- 表格组件 -->
      <Spreadsheet />
    </div>
    
    <!-- 底部工具栏 -->
    <footer class="app-footer">
      <Toolbar />
    </footer>
  </div>
</template>

<!-- ============ 样式 ============ -->
<style scoped>
.app {
  /* 垂直排列 */
  display: flex;
  flex-direction: column;
  
  /* 占据整个视口 */
  height: 100vh;
  
  /* 背景色 */
  background-color: #f9f9f9;
}

.app-header {
  /* 内边距 */
  padding: 12px 20px;
  
  /* 背景色 */
  background-color: white;
  
  /* 边框 */
  border-bottom: 1px solid #e0e0e0;
  
  /* 阴影 */
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
}

.app-header h1 {
  /* 消除默认边距 */
  margin: 0;
  
  /* 字体大小 */
  font-size: 20px;
  
  /* 字重 */
  font-weight: 600;
  
  /* 颜色 */
  color: #333;
  
  /* 行高 */
  line-height: 1.5;
}

.app-body {
  /* 占据剩余空间 */
  flex: 1;
  
  /* 水平排列（如果有侧边栏可以放这里） */
  display: flex;
  
  /* 隐藏溢出 */
  overflow: hidden;
}

.app-footer {
  /* 内边距 */
  padding: 8px 20px;
  
  /* 背景色 */
  background-color: white;
  
  /* 边框 */
  border-top: 1px solid #e0e0e0;
  
  /* 字体 */
  font-size: 12px;
  color: #666;
}
</style>