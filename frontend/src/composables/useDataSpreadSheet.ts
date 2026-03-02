// Data-aware spreadsheet composable
import { ref, computed, watch } from 'vue'
import type { Cell, Column, BackendRow, UIGrid, RowIdMap, ColIdMap } from '../types'
import { useDatabase } from './useDatabase'
import { useSpreadSheet } from './useSpreadSheet'

const SCROLL_THRESHOLD = 200

export function useDataSpreadSheet() {
  // Use existing spreadsheet for UI state
  const spreadsheet = useSpreadSheet()
  const database = useDatabase()

  // Mapping between UI row/col and database row/column IDs
  const rowIdMap = ref<Map<number, number>>(new Map()) // UI row index -> Database row ID
  const colIdMap = ref<Map<number, number>>(new Map()) // UI col index -> Database column ID

  // Sync database data to UI state
  watch(
    () => database.uiGrid.value,
    (grid: UIGrid) => {
      if (!grid.columns.length || !grid.rows.length) {
        return
      }

      // Update column mapping
      colIdMap.value.clear()
      grid.columns.forEach((col: Column, index: number) => {
        colIdMap.value.set(index, col.ID)
      })

      // Update row mapping
      rowIdMap.value.clear()
      grid.rows.forEach((row: BackendRow, index: number) => {
        rowIdMap.value.set(index, row.ID)
      })

      // Update spreadsheet dimensions
      spreadsheet.state.value.rows = Math.max(spreadsheet.state.value.rows, grid.rows.length)
      spreadsheet.state.value.cols = Math.max(spreadsheet.state.value.cols, grid.columns.length)

      // Sync cell values
      const cells = spreadsheet.state.value.cells
      cells.clear()

      grid.rows.forEach((row: BackendRow, rowIndex: number) => {
        grid.columns.forEach((col: Column, colIndex: number) => {
          const cellValue = grid.cellMap.get(`${row.ID}-${col.ID}`) || ''
          const key = `${rowIndex}-${colIndex}`
          cells.set(key, {
            value: cellValue,
            row: rowIndex,
            col: colIndex,
            selected: false
          })
        })
      })
    },
    { deep: true }
  )

  // Get database IDs for UI coordinates
  function getDatabaseIds(uiRow: number, uiCol: number): { rowID: number | null, columnID: number | null } {
    return {
      rowID: rowIdMap.value.get(uiRow) || null,
      columnID: colIdMap.value.get(uiCol) || null
    }
  }

  // Get UI coordinates for database IDs
  function getUICoordinates(rowID: number, columnID: number): { row: number | null, col: number | null } {
    let uiRow: number | null = null
    let uiCol: number | null = null

    // Find UI row index
    for (const [index, id] of rowIdMap.value.entries()) {
      if (id === rowID) {
        uiRow = index
        break
      }
    }

    // Find UI column index
    for (const [index, id] of colIdMap.value.entries()) {
      if (id === columnID) {
        uiCol = index
        break
      }
    }

    return { row: uiRow, col: uiCol }
  }

  // Handle cell update - sync to database
  async function updateCellWithSync(uiRow: number, uiCol: number, value: string): Promise<void> {
    // Update UI state
    spreadsheet.updateCell(value)

    // Sync to database if we have mappings
    const ids = getDatabaseIds(uiRow, uiCol)
    if (ids.rowID && ids.columnID) {
      try {
        await database.updateCellValue(ids.rowID, ids.columnID, value)
      } catch (error) {
        console.error('Failed to sync cell to database:', error)
        // TODO: Revert UI change or show error
      }
    }
  }

  // Handle cell click
  function handleCellClick(row: number, col: number) {
    spreadsheet.selectCell(row, col)
  }

  // Create new row
  async function createNewRow(): Promise<number | null> {
    try {
      const rowID = await database.createNewRow()
      // Mapping will be updated via watch
      return rowID
    } catch (error) {
      console.error('Failed to create row:', error)
      return null
    }
  }

  // Delete selected row
  async function deleteSelectedRow(): Promise<void> {
    const selected = spreadsheet.state.value.selectedCell
    if (!selected) return

    const ids = getDatabaseIds(selected.row, selected.col)
    if (ids.rowID) {
      try {
        await database.deleteRow(ids.rowID)
        // Mapping will be updated via watch
      } catch (error) {
        console.error('Failed to delete row:', error)
      }
    }
  }

  // Load more rows on scroll
  function handleScroll(event: Event): void {
    const container = event.target as HTMLElement
    if (!container) return
    const scrollTop = container.scrollTop
    const clientHeight = container.clientHeight
    const scrollHeight = container.scrollHeight

    // Load more rows when near bottom
    if (scrollTop + clientHeight > scrollHeight - SCROLL_THRESHOLD) {
      if (database.currentTable.value && !database.isLoading.value) {
        const currentCount = database.rows.value.length
        database.loadRows(database.currentTable.value.ID, currentCount, 50).catch((error) => {
          console.error('Failed to load more rows:', error)
        })
      }
    }

    // Also call original scroll handler for UI expansion
    spreadsheet.expandTable(
      Math.floor((scrollTop + clientHeight) / 30),
      Math.floor(container.scrollLeft + container.clientWidth) / 100
    )
  }

  // Combined visible cells (from spreadsheet)
  const visibleCells = spreadsheet.visibleCells

  // Current table info
  const currentTable = database.currentTable
  const columns = database.columns
  const isLoading = database.isLoading
  const error = database.error
  const currentProject = database.currentProject

  return {
    // State
    state: spreadsheet.state,
    visibleCells,
    cellAddress: spreadsheet.cellAddress,
    currentTable,
    columns,
    isLoading,
    error,
    currentProject,

    // Actions
    selectCell: spreadsheet.selectCell,
    updateCell: updateCellWithSync,
    handleCellClick,
    createNewRow,
    deleteSelectedRow,
    handleScroll,

    // Database actions
    loadProject: database.loadProject,
    createProject: database.createProject,
    selectTable: database.selectTable,

    // Utilities
    getCell: spreadsheet.getCell,
    colIndexToLetter: spreadsheet.colIndexToLetter,
    getDatabaseIds,
    getUICoordinates
  }
}