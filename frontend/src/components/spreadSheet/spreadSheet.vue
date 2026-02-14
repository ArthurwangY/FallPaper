<script setup lang="ts">
import {ref,onMounted} from 'vue'
import { useSpreadSheet } from '../../composables/useSpreadSheet'
import Cell from './Cell.vue'
import { valueToNode } from '@babel/types'

const {state,visibleCells,selectCell,updateCell} = useSpreadSheet()

const handleCellClick = (row: number,col: number)=>{
    selectCell(row,col)
}

const handleCellUpdate = (row: number,col: number,value: string)=>{
    const cellkey = `${row}-${col}`

    const cell = state.value.cells.get(cellkey)

    if(cell){
        cell.value = value
    }
}

const handleScroll = (event:Event)=>{
    const container = event.target as HTMLElement
    
    const scrollTop = container.scrollTop
    const scrollLeft = container.scrollLeft
    const clientHeight = container.clientHeight
    const clientWidth = container.clientWidth
    const scrollHeight = container.scrollHeight
    const scrollWidth = container.scrollWidth

    if (scrollTop+clientHeight > scrollHeight-200){
        const lastVisibleRow = Math.floor((scrollTop + clientHeight)/30)

        state.value.rows = Math.max(state.value.rows,lastVisibleRow + 50)
    }
    if (scrollLeft+clientWidth > scrollWidth - 200){
        const lastVisibleCol = Math.floor((scrollLeft+clientWidth)/100)
        state.value.cols = Math.max(state.value.cols,lastVisibleCol+10)
    }
}
</script>

<template>
    <div class="spreadSheet">
        <div class="table-container" @scroll="handleScroll">
            <div class="table">
                <div
                v-for="(row,rowIndex) in visibleCells"
                :key = "rowIndex"
                class="table-row"
                >
                <Cell
                v-for="(cell,colIndex) in row"
                :key="`${rowIndex}-${colIndex}`"
                :value = "cell.value"
                :row  = "rowIndex"
                :col  = "colIndex"
                :selected = "state.selectedCell?.row === rowIndex && state.selectedCell?.col === colIndex"
                :on-cell-click = "handleCellClick" 
                @update = "(value)=>handleCellUpdate(rowIndex,colIndex,value)"
                />
                </div>        
            </div>
        </div>
    </div>
</template>

<style scoped>
.spreadSheet {
  /* 占据父容器的全部空间 */
  flex: 1;
  
  /* 垂直排列 */
  display: flex;
  flex-direction: column;
  
  /* 隐藏溢出，由内部容器处理滚动 */
  overflow: hidden;
  
  /* 背景色 */
  background-color: #f9f9f9;
}

.table-container {
  /* 占据剩余空间 */
  flex: 1;
  
  /* 启用滚动 */
  overflow: auto;
  
  /* 边框 */
  border: 1px solid #ddd;
  
  /* 阴影 */
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
}

.table {
  /* 使用 table 布局，确保列宽一致 */
  display: table;
  
  /* 固定表格布局，提高性能 */
  table-layout: fixed;
  
  /* 最小宽度适应内容 */
  min-width: fit-content;
}

.table-row {
  /* table 行布局 */
  display: table-row;
}

/* 滚动条样式 - WebKit 浏览器（Chrome, Safari, Edge） */

/* 滚动条宽度 */
.table-container::-webkit-scrollbar {
  width: 8px;    /* 垂直滚动条宽度 */
  height: 8px;   /* 水平滚动条高度 */
}

/* 滚动条轨道 */
.table-container::-webkit-scrollbar-track {
  background: #f1f1f1;
  border-radius: 4px;
}

/* 滚动条滑块 */
.table-container::-webkit-scrollbar-thumb {
  background: #c1c1c1;
  border-radius: 4px;
}

/* 滑块悬停效果 */
.table-container::-webkit-scrollbar-thumb:hover {
  background: #a8a8a8;
}
</style>