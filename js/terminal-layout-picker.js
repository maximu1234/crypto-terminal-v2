/**
 * Одна кнопка сетки. В меню — матрица 3×3:
 * мышь закрашивает прямоугольник от левого верхнего угла, клик применяет.
 * Вид Clean убирает сетку графика и линию последней цены.
 */
const MATRIX =
3;

function parseLayoutId(
id
){

const pair =
String(
id ||
""
).match(
/^([1-3])x([1-3])$/
);

if(
!pair
){
return {
rows:
1,
cols:
1
};
}

return {
rows:
Number(
pair[1]
),
cols:
Number(
pair[2]
)
};

}

function headerControls(){

return document.querySelector(
"#header #header-controls"
);

}

function ensureHeaderControls(){

const ready =
headerControls();

if(
ready
){
return ready;
}

const header =
document.querySelector(
"#header"
);

if(
!header
){
return null;
}

const cell =
document.createElement(
"div"
);
cell.id =
"header-controls";
cell.className =
"header-right-controls";
header.appendChild(
cell
);
return cell;

}

export function mountTerminalLayoutPicker(
{
getLayout,
onSelect,
getLook,
onLook
}
){

const api =
{
syncIcon(){},
closeMenu(){}
};

const anchor =
headerControls();

if(
!anchor
){
let tries =
0;
const waitTimer =
setInterval(
()=>{
tries++;
const next =
headerControls();

if(
next
){
clearInterval(
waitTimer
);
publish(
mountInto(
next
)
);
return;
}

if(
tries >=
25
){
clearInterval(
waitTimer
);
const made =
ensureHeaderControls();

if(
made
){
publish(
mountInto(
made
)
);
}
}
},
100
);
return api;
}

publish(
mountInto(
anchor
)
);
return api;

function publish(
next
){

if(
!next
){
return;
}

api.syncIcon =
()=>
next.syncIcon();
api.closeMenu =
()=>
next.closeMenu();

}

function mountInto(
anchor
){

document.querySelector(
".coins-layout-picker-wrap"
)?.remove();

const wrap =
document.createElement(
"div"
);
wrap.className =
"coins-layout-picker-wrap";

const button =
document.createElement(
"button"
);
button.type =
"button";
button.className =
"coins-layout-picker-btn";
button.title =
"Сетка графиков";
button.setAttribute(
"aria-label",
"Сетка графиков"
);
button.setAttribute(
"aria-expanded",
"false"
);
button.innerHTML =
`<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path fill="currentColor" d="M1 1h6.2v6.2H1V1zm7.8 0H15v6.2H8.8V1zM1 8.8h6.2V15H1V8.8zm7.8 0H15V15H8.8V8.8z"/></svg>`;

const menu =
document.createElement(
"div"
);
menu.className =
"coins-layout-menu";
menu.hidden =
true;

const cells =
[];

for(
let row =
1;
row <=
MATRIX;
row++
){

for(
let col =
1;
col <=
MATRIX;
col++
){
const cell =
document.createElement(
"button"
);
cell.type =
"button";
cell.className =
"coins-layout-matrix-cell";
cell.dataset.row =
String(
row
);
cell.dataset.col =
String(
col
);
cell.setAttribute(
"aria-label",
`${row}×${col}`
);
cells.push(
cell
);
}

}

menu.innerHTML =
`<p class="coins-layout-menu-label">Сетка</p><div class="coins-layout-matrix"></div><p class="coins-layout-menu-label">Вид</p><div class="coins-layout-look"><button type="button" class="coins-layout-look-btn" data-look="standard"><span class="coins-layout-look-preview coins-layout-look-preview--standard"></span><span>Standard</span></button><button type="button" class="coins-layout-look-btn" data-look="clean"><span class="coins-layout-look-preview coins-layout-look-preview--clean"></span><span>Clean</span></button></div>`;

const matrix =
menu.querySelector(
".coins-layout-matrix"
);

for(
const cell of
cells
){
matrix.appendChild(
cell
);
}

wrap.append(
button,
menu
);

const tfBar =
anchor.querySelector(
".coins-tf-desktop"
);

if(
tfBar
){
anchor.insertBefore(
wrap,
tfBar
);
}else{
anchor.appendChild(
wrap
);
}

let hover =
null;

function currentGrid(){

return parseLayoutId(
getLayout?.()
);

}

function paintMatrix(
rows,
cols
){

for(
const cell of
cells
){
const row =
Number(
cell.dataset.row
);
const col =
Number(
cell.dataset.col
);
const on =
row <=
rows &&
col <=
cols;
cell.classList.toggle(
"is-lit",
on
);
}

}

function paintLook(){

const look =
getLook?.() ||
"clean";

menu.querySelectorAll(
"[data-look]"
).forEach(
item=>{
item.classList.toggle(
"is-active",
item.dataset.look ===
look
);
}
);

}

function openMenu(){

const grid =
hover ||
currentGrid();
paintMatrix(
grid.rows,
grid.cols
);
paintLook();
menu.hidden =
false;
button.setAttribute(
"aria-expanded",
"true"
);

}

function closeMenu(){

menu.hidden =
true;
hover =
null;
button.setAttribute(
"aria-expanded",
"false"
);

}

button.addEventListener(
"click",
e=>{
e.stopPropagation();

if(
menu.hidden
){
openMenu();
}else{
closeMenu();
}

}
);

matrix.addEventListener(
"pointermove",
e=>{

const cell =
e.target.closest?.(
".coins-layout-matrix-cell"
);

if(
!cell
){
return;
}

hover =
{
rows:
Number(
cell.dataset.row
),
cols:
Number(
cell.dataset.col
)
};
paintMatrix(
hover.rows,
hover.cols
);

}
);

matrix.addEventListener(
"pointerleave",
()=>{
hover =
null;
const grid =
currentGrid();
paintMatrix(
grid.rows,
grid.cols
);
}
);

matrix.addEventListener(
"click",
e=>{

const cell =
e.target.closest?.(
".coins-layout-matrix-cell"
);

if(
!cell
){
return;
}

e.stopPropagation();
const rows =
Number(
cell.dataset.row
);
const cols =
Number(
cell.dataset.col
);
onSelect?.(
`${rows}x${cols}`
);
closeMenu();

}
);

menu.querySelector(
".coins-layout-look"
)?.addEventListener(
"click",
e=>{

const item =
e.target.closest?.(
"[data-look]"
);

if(
!item
){
return;
}

e.stopPropagation();
onLook?.(
item.dataset.look
);
paintLook();

}
);

document.addEventListener(
"pointerdown",
e=>{

if(
!wrap.contains(
e.target
)
){
closeMenu();
}

}
);

return {
syncIcon(){
if(
!menu.hidden
){
const grid =
currentGrid();
paintMatrix(
grid.rows,
grid.cols
);
paintLook();
}
},
closeMenu
};

}

}
