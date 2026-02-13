<script setup lang="ts">
import { ref, onMounted } from 'vue'

// 表格数据
const tableData = ref([
  ['A1', 'B1', 'C1'],
  ['A2', 'B2', 'C2'],
  ['A3', 'B3', 'C3']
])

// 当前选中的单元格
const selectedCell = ref({ row: 0, col: 0 })

const selectCell = (row: number, col: number) => {
  selectedCell.value = { row, col }
}

const updateCell = (value: string) => {
  const { row, col } = selectedCell.value
  tableData.value[row][col] = value
}
</script>

<template>
  <div class="container">
    <h1>FallPaper</h1>
    
    <div class="table">
      <div 
        v-for="(row, rowIndex) in tableData" 
        :key="rowIndex" 
        class="table-row"
      >
        <div 
          v-for="(cell, colIndex) in row" 
          :key="colIndex"
          class="cell"
          :class="{ selected: selectedCell.row === rowIndex && selectedCell.col === colIndex }"
          @click="selectCell(rowIndex, colIndex)"
        >
          {{ cell }}
        </div>
      </div>
    </div>

    <div class="toolbar">
      <input 
        type="text" 
        v-model="tableData[selectedCell.row][selectedCell.col]"
        placeholder="编辑单元格"
      />
    </div>
  </div>
</template>

<style scoped>
.container {
  padding: 20px;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto;
}

.table {
  margin-top: 20px;
  border: 1px solid #ddd;
  display: inline-block;
}

.table-row {
  display: flex;
}

.cell {
  border: 1px solid #ddd;
  padding: 10px 20px;
  min-width: 100px;
  cursor: pointer;
}

.cell.selected {
  background-color: #42b983;
  color: white;
}

.toolbar {
  margin-top: 20px;
}

.toolbar input {
  padding: 8px 12px;
  font-size: 14px;
  border: 1px solid #ddd;
  border-radius: 4px;
}
</style>