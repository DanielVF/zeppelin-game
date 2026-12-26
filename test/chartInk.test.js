import test from 'node:test'
import assert from 'node:assert/strict'
import {chartTable,inkMarkup,pencilPoints,restoreMark,restoreView} from '../src/chartInk.js'

const line={id:7,kind:'bearing',a:10,b:20,x:40,y:20,z:1}

test('the ship keeps the navigator’s marks until they are erased',()=>{
 const table=chartTable()
 table.command({type:'ink',mark:line})
 const first=table.marks
 table.command({type:'ink',mark:line})
 assert.equal(table.marks,first)
 table.command({type:'ink',mark:{id:8,kind:'time',a:1,b:2,z:1,text:'09h14'}})
 assert.deepEqual(table.marks.map(m=>m.id),[7,8])
 table.command({type:'erase',id:7})
 assert.deepEqual(table.marks.map(m=>m.id),[8])
})

test('the wall keeps the last view of the map until the next flight',()=>{
 const table=chartTable()
 assert.equal(table.view,null)
 table.command({type:'chartView',view:[-90.123,30,1.5,560]})
 assert.deepEqual(table.view,[-90.12,30,1.5,560])
 table.command({type:'chartView',view:[NaN,0,1,420]})
 assert.deepEqual(table.view,[-90.12,30,1.5,560])
 table.turn()
 assert.equal(table.view,null)
 assert.deepEqual(restoreView([0,0,99,4999]),[0,0,4,2000])
})

test('marks from other players cannot carry markup or stray values',()=>{
 for(const mark of [null,{},{...line,id:'7'},{...line,x:'<img>'},{...line,a:1e9},{...line,kind:'constructor'},
   {id:1,kind:'time',a:0,b:0,z:1,text:'<b>x</b>'},{id:1,kind:'pencil',points:[1,2,3]},
   {id:1,kind:'pencil',points:Array(2*pencilPoints+2).fill(1)}])assert.equal(restoreMark(mark),undefined)
 assert.deepEqual(restoreMark({...line,html:'<script>'}),line)
})

test('a long session drops the oldest marks before they flood the network',()=>{
 const table=chartTable()
 for(let id=1;id<=260;id++)table.command({type:'ink',mark:{id,kind:'pencil',points:Array(2*pencilPoints).fill(1234.56)}})
 assert.ok(JSON.stringify(table.marks).length<=100000)
 assert.equal(table.marks.at(-1).id,260)
})

test('distances and bearings are lettered from chart coordinates',()=>{
 assert.match(inkMarkup(line,.012),/>090°</)
 assert.match(inkMarkup({...line,x:10,y:80},.012),/>180°</)
 assert.match(inkMarkup({...line,kind:'dividers',x:34},.012),/>2\.00 km</)
})
