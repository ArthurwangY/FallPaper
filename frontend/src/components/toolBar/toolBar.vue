<script setup lang="ts">

import { computed } from 'vue';
import { useSpreadSheet } from '../../composables/useSpreadSheet';

const { state ,cellAddress }=useSpreadSheet()
const statusText = computed(()=>{
    if (!state.value.selectedCell) {
        return 'Ready'
    }
    return 'Ready'
})
</script>

<template>
    <div class="toolBar">
        <div class="cell-info">
            <span class="label"></span>
            <span class="address">{{ cellAddress }}</span>
        </div>
        <div class="status">
            <span class = "status-text">{{ statusText }}</span>
        </div>
    </div>
</template>

<style scoped>
.toolbar {
  /* 水平排列 */
  display: flex;
  align-items: center;
  
  /* 间距 */
  gap: 20px;
  padding: 8px 16px;
  
  /* 背景色 */
  background-color: white;
  
  /* 边框 */
  border-top: 1px solid #e0e0e0;
  
  /* 字体 */
  font-size: 13px;
  color: #666;
}

.cell-info {
  display: flex;
  align-items: center;
  gap: 8px;
}

.label {
  font-size: 12px;
  color: #999;
}

.address {
  font-weight: 600;
  color: #333;
  font-family: 'Courier New', monospace;
  padding: 2px 8px;
  background-color: #f5f5f5;
  border-radius: 4px;
  min-width: 60px;
  text-align: center;
}

.status {
  display: flex;
  align-items: center;
}

.status-text {
  font-size: 12px;
  color: #666;
}
</style>