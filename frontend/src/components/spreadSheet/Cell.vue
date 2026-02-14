<script setup lang="ts">
//define sigle cell
import {computed} from 'vue'
interface Props{
    value :string
    row :number
    col :number
    selected :boolean
    onCellClick:(row:number,col:number)=>void //click event callback func
}

const props = defineProps<Props>()
const emit  = defineEmits<{
    update :[value:string]
}>()
const colLetter = computed(()=>{
    let letter =' '
    let col = props.col
    while (col>=0){
    letter = String.fromCharCode(65+(col % 26))+letter
    col = Math.floor(col/26)-1
}
return letter
})
//notify the parent component when click cell
const handleClick = ()=>{
    props.onCellClick(props.row,props.col)
}
//content in cell change when user input 
const handleInpt = (e:Event)=>{
    const target =e.target as HTMLDivElement
    emit('update',target.innerText)
}
//content in cell change when out of focus
const handleBlur = ()=>{
    emit('update',props.value)
}

</script>

<template>
    <div
        class="cell"
        :class="{selected}"
        @click="handleClick"
        @input="handleInpt"
        @blur="handleBlur"
    >
    {{ value ||'&nbsp;' }}
    </div>
</template>

<style scoped>
.cell{
    display: table-cell;

    border: 1px solid #e0e0e0;
/*size */
    min-width: 100px;
    min-height: 30px;
/*padding mains space between the element and the border*/
    padding: 4px 8px;

    cursor: default;

    outline: none;

    user-select: none;
/*process when overflow*/
    overflow: hidden;    
    text-overflow: ellipsis;
    white-space: nowrap;

    font-size: 13px;
    color: #333;

    background-color: white;
}

.cell:hopver{
    background-color: #f5f5f5;
    
}

.cell.selected{
    background-color: #42b983;
    color: white;
    border: black;
    z-index: 10;
    user-select: text;
}
.cell.cell.selected:hover{
    background-color: #3aa876;
}
.cell[selected]:focus{
    box-shadow: inset 0 0 0 2px rgba(255,255,255,0.5);
}
</style>