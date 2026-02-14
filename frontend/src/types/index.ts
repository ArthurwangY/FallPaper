//this is a file to define struct in table,because we use TypeScript now 

import { NumberLiteralTypeAnnotation } from "@babel/types"
//define Cell porperties
export interface Cell{
    value: string
    row  : number
    col  : number
    selected ?: boolean
}
//define table porperties
export interface TableState{
    rows : number
    cols : number
    cells: Map<string,Cell>
    selectedCell:{row:number;col:number}|null
}
//configure column width data
//columns can have different width
export interface ColumnWidth{
    [colIndex:number]:number    //key is column Index; the value is the width ,and the unit is pixels
}

export interface RowHeight{
    [rowIndex:number]:number
}
