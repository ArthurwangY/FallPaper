<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useDataSpreadSheet } from '../../composables/useDataSpreadSheet'
import Cell from './Cell.vue'

const {
  state,
  visibleCells,
  cellAddress,
  selectCell,
  updateCell,
  handleCellClick,
  handleScroll,
  isLoading,
  error,
  currentTable,
  columns,
  currentProject,
  createProject,
  loadProject
} = useDataSpreadSheet()

const fileInput = ref<HTMLInputElement | null>(null)

const handleCellUpdate = (row: number, col: number, value: string) => {
  updateCell(row, col, value)
}

const reloadPage = () => {
  window.location.reload()
}

const handleCreateProject = async () => {
  try {
    console.log('Creating new project...')
    await createProject()
    console.log('Project created successfully')
  } catch (err) {
    console.error('Failed to create project:', err)
    // 可以在这里显示错误信息给用户
  }
}

const handleOpenProject = async () => {
  console.log('Opening file dialog...')
  // 触发隐藏的文件输入元素
  if (fileInput.value) {
    fileInput.value.click()
  }
}

const handleFileSelected = async (event: Event) => {
  const input = event.target as HTMLInputElement
  if (!input.files || input.files.length === 0) {
    return
  }

  const file = input.files[0]
  const filePath = (file as any).path || file.name
  console.log('Selected file:', file.name, filePath)

  try {
    // 使用文件的path属性（在Electron/Wails中可用）
    await loadProject(filePath)
    console.log('Project loaded successfully')
  } catch (err) {
    console.error('Failed to load project:', err)
    // 可以在这里显示错误信息给用户
  }

  // 重置文件输入，以便可以选择同一个文件再次
  input.value = ''
}

// Initialize with default project for testing
onMounted(async () => {
  // For testing: create a default project
  // In production, this would be triggered by user action
  try {
    // TODO: Remove this test code - replace with project selection UI
    console.log('Initializing spreadsheet...')
  } catch (err) {
    console.error('Failed to initialize:', err)
  }
})
</script>

<template>
  <div class="spreadSheet">
    <!-- Loading state -->
    <div v-if="isLoading" class="loading-overlay">
      <div class="loading-spinner"></div>
      <div class="loading-text">Loading...</div>
    </div>

    <!-- Error state -->
    <div v-if="error" class="error-overlay">
      <div class="error-message">{{ error }}</div>
      <button class="error-retry" @click="reloadPage">Retry</button>
    </div>

    <!-- No project opened -->
    <div v-if="!currentProject && !isLoading" class="empty-state">
      <div class="empty-icon">📋</div>
      <div class="empty-title">No Project Opened</div>
      <div class="empty-description">
        Open or create a project to start working with tables.
      </div>
      <div class="empty-actions">
        <button class="btn-primary" @click="handleCreateProject">Create Project</button>
        <button class="btn-secondary" @click="handleOpenProject">Open Project</button>
      </div>
    </div>

    <!-- Table view -->
    <div v-else class="table-container" @scroll="handleScroll">
      <!-- Column headers -->
      <div class="column-headers" v-if="columns && columns.length > 0">
        <div class="header-cell corner"></div>
        <div
          v-for="(col, index) in columns"
          :key="col.ID"
          class="header-cell"
          :style="{ width: col.Width + 'px' }"
        >
          {{ col.Name }}
        </div>
      </div>

      <!-- Table body -->
      <div class="table-body">
        <!-- Row numbers -->
        <div class="row-numbers">
          <div
            v-for="(row, rowIndex) in visibleCells"
            :key="'row-' + rowIndex"
            class="row-number"
          >
            {{ rowIndex + 1 }}
          </div>
        </div>

        <!-- Data cells -->
        <div class="table">
          <div
            v-for="(row, rowIndex) in visibleCells"
            :key="rowIndex"
            class="table-row"
          >
            <Cell
              v-for="(cell, colIndex) in row"
              :key="`${rowIndex}-${colIndex}`"
              :value="cell.value"
              :row="rowIndex"
              :col="colIndex"
              :selected="state.selectedCell?.row === rowIndex && state.selectedCell?.col === colIndex"
              :on-cell-click="handleCellClick"
              @update="(value) => handleCellUpdate(rowIndex, colIndex, value)"
            />
          </div>
        </div>
      </div>
    </div>

    <!-- Hidden file input for opening projects -->
    <input
      ref="fileInput"
      type="file"
      style="display: none"
      accept=".fp,.db"
      @change="handleFileSelected"
    />
  </div>
</template>

<style scoped>
.spreadSheet {
  flex: 1;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  background-color: #f9f9f9;
  position: relative;
}

/* Loading overlay */
.loading-overlay {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-color: rgba(255, 255, 255, 0.8);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  z-index: 100;
}

.loading-spinner {
  width: 40px;
  height: 40px;
  border: 4px solid #f3f3f3;
  border-top: 4px solid #42b983;
  border-radius: 50%;
  animation: spin 1s linear infinite;
}

@keyframes spin {
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
}

.loading-text {
  margin-top: 12px;
  color: #666;
  font-size: 14px;
}

/* Error overlay */
.error-overlay {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-color: rgba(255, 255, 255, 0.9);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  z-index: 100;
  padding: 20px;
}

.error-message {
  color: #f44336;
  font-size: 16px;
  margin-bottom: 16px;
  text-align: center;
  max-width: 400px;
}

.error-retry {
  padding: 8px 16px;
  background-color: #42b983;
  color: white;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  font-size: 14px;
}

.error-retry:hover {
  background-color: #3aa876;
}

/* Empty state */
.empty-state {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 40px;
  text-align: center;
}

.empty-icon {
  font-size: 48px;
  margin-bottom: 16px;
}

.empty-title {
  font-size: 20px;
  font-weight: 600;
  color: #333;
  margin-bottom: 8px;
}

.empty-description {
  font-size: 14px;
  color: #666;
  margin-bottom: 24px;
  max-width: 400px;
}

.empty-actions {
  display: flex;
  gap: 12px;
}

.btn-primary,
.btn-secondary {
  padding: 10px 20px;
  border-radius: 4px;
  font-size: 14px;
  cursor: pointer;
  border: none;
}

.btn-primary {
  background-color: #42b983;
  color: white;
}

.btn-primary:hover {
  background-color: #3aa876;
}

.btn-secondary {
  background-color: #f5f5f5;
  color: #333;
  border: 1px solid #ddd;
}

.btn-secondary:hover {
  background-color: #e9e9e9;
}

/* Table container */
.table-container {
  flex: 1;
  display: flex;
  flex-direction: column;
  overflow: auto;
  border: 1px solid #ddd;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
}

/* Column headers */
.column-headers {
  display: flex;
  background-color: #f8f9fa;
  border-bottom: 1px solid #ddd;
  position: sticky;
  top: 0;
  z-index: 10;
}

.header-cell {
  padding: 8px;
  font-weight: 600;
  font-size: 12px;
  color: #666;
  border-right: 1px solid #ddd;
  min-height: 32px;
  display: flex;
  align-items: center;
  justify-content: center;
  text-align: center;
  flex-shrink: 0;
}

.header-cell.corner {
  width: 40px;
  background-color: #f8f9fa;
  border-right: 1px solid #ddd;
}

/* Table body */
.table-body {
  display: flex;
  flex: 1;
  overflow: auto;
}

/* Row numbers */
.row-numbers {
  background-color: #f8f9fa;
  border-right: 1px solid #ddd;
  position: sticky;
  left: 0;
  z-index: 5;
}

.row-number {
  width: 40px;
  height: 30px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 12px;
  color: #666;
  border-bottom: 1px solid #e0e0e0;
  flex-shrink: 0;
}

/* Table */
.table {
  display: table;
  table-layout: fixed;
  min-width: fit-content;
}

.table-row {
  display: table-row;
}

/* Scrollbar styles */
.table-container::-webkit-scrollbar {
  width: 8px;
  height: 8px;
}

.table-container::-webkit-scrollbar-track {
  background: #f1f1f1;
  border-radius: 4px;
}

.table-container::-webkit-scrollbar-thumb {
  background: #c1c1c1;
  border-radius: 4px;
}

.table-container::-webkit-scrollbar-thumb:hover {
  background: #a8a8a8;
}
</style>