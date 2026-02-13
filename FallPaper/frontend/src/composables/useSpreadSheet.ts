//this is a file to define table logic, it uses composable API of Vue3
import {ref,computed} from 'vue'
import type { TableState,Cell } from '../types'
//useSpreadSheet func,used for displayed and operating the status of the table

export function useSpreadSheet(){
//define status
//ref() create response data
//UI refreash auto when data changed
const state = ref<TableState>({
    rows :100,
    cols :26,
    cells:new Map(),
    selectedCell:{row:0,col:0}  //A1 is selected bydefault
})

//get the cell at the specified postion
const getCell = (row:number,col:number):Cell =>{
    const key ='${row}-${col}'

//create a new one if the cell doesnot exist

if(!state.value.cells.has(key)){
const newCell :Cell ={
    value :'',
    row : row,
    col : col
}
    state.value.cells.set(key,newCell)
}
    return state.value.cells.get(key)!
}
    const visibleCells = computed(()=>{
        const cells:Cell[][] = []
        for(let r=0;r<state.value.rows;r++){
            const row:Cell[] = []
            for (let c=0;c<state.value.cols;c++){
                row.push(getCell(r,c))
            }
            cells.push(row)
        }
        return cells
    })

    const colIndexToLetter = (col:number):string =>{
        let letter =''
        let c = col
        while (c>0){
            letter = String.fromCharCode(65+(c%26))+letter
            c=Math.floor(c/26)-1
        }
        return letter
    }

    const cellAddress = computed(()=>{
        if(!state.value.selectedCell)return'A1'
        const { row,col }=state.value.selectedCell
        const letter = colIndexToLetter(col)
        const number = row +1
        return `${letter}${number}`
    })
}
