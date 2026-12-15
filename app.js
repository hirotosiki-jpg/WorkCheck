// WorkCheck Ver.1.2.0 trial 2
// Step 5: PWA対応（既存機能維持）
let rooms = ["会議室1","会議室2","会議室3","音楽室","和室1","和室2","和室3","和室4","調理室","体育室"].map((name,index)=>({id:`room-${String(index+1).padStart(3,"0")}`,name,items:[]}));
let nextRoomId = 11;
let nextItemId = 1;
let activeRoomId = null;
const $ = id => document.getElementById(id);
const STORAGE_KEY = "workcheck-data-v1";
let storageBlocked = false;
// 業務データは部屋データとは別キーで管理する。
const TASK_KEY = "workcheck-tasks-v1";
const TASK_DEFINITIONS = [
    {
        "id": "early-front-general",
        "name": "総合",
        "group": "early-front",
        "label": "早番・前"
    },
    {
        "id": "early-front-opening",
        "name": "開館準備",
        "group": "early-front",
        "label": "早番・前"
    },
    {
        "id": "early-front-counter",
        "name": "窓口準備",
        "group": "early-front",
        "label": "早番・前"
    },
    {
        "id": "early-front-handover",
        "name": "引継準備",
        "group": "early-front",
        "label": "早番・前"
    },
    {
        "id": "early-back-general",
        "name": "総合",
        "group": "early-back",
        "label": "早番・後"
    },
    {
        "id": "early-back-morning",
        "name": "午前の利用準備",
        "group": "early-back",
        "label": "早番・後"
    },
    {
        "id": "early-back-previous",
        "name": "前日業務の確認",
        "group": "early-back",
        "label": "早番・後"
    },
    {
        "id": "late-front-general",
        "name": "総合",
        "group": "late-front",
        "label": "遅番・前"
    },
    {
        "id": "late-front-night",
        "name": "夜間利用準備",
        "group": "late-front",
        "label": "遅番・前"
    },
    {
        "id": "late-front-closing",
        "name": "締め作業",
        "group": "late-front",
        "label": "遅番・前"
    },
    {
        "id": "late-front-final",
        "name": "最終確認",
        "group": "late-front",
        "label": "遅番・前"
    },
    {
        "id": "late-back-general",
        "name": "総合",
        "group": "late-back",
        "label": "遅番・後"
    },
    {
        "id": "late-back-closing",
        "name": "締め作業",
        "group": "late-back",
        "label": "遅番・後"
    },
    {
        "id": "late-back-final",
        "name": "最終確認",
        "group": "late-back",
        "label": "遅番・後"
    }
];
const tasks = TASK_DEFINITIONS.map(task=>({...task,items:[]}));
let nextTaskItemId = 1;
let taskStorageBlocked = false;
function taskWarning(message) {
    $("task-storage-warning").hidden = !message;
    $("task-storage-warning").textContent = message;
}
function loadTasks() {
    try {
        const raw = localStorage.getItem(TASK_KEY);
        if (raw === null) return;
        const data = JSON.parse(raw), ids = new Set(), taskIds = new Set();
        if (!data || data.version !== 1 || !Number.isSafeInteger(data.nextItemId) || data.nextItemId < 1 || !Array.isArray(data.tasks)) throw Error("Invalid tasks");
        for (const task of data.tasks) {
            if (!task || !tasks.some(t=>t.id===task.id) || taskIds.has(task.id) || !Array.isArray(task.items)) throw Error("Invalid task");
            taskIds.add(task.id);
            for (const item of task.items) {
                if (!item || typeof item.id!=="string" || !/^task-item-\d+$/.test(item.id) || ids.has(item.id) || Number(item.id.slice(10))>=data.nextItemId || typeof item.name!=="string" || !item.name.trim() || typeof item.checked!=="boolean") throw Error("Invalid item");
                ids.add(item.id);
            }
        }
        for (const task of tasks) task.items = data.tasks.find(t=>t.id===task.id)?.items || [];
        nextTaskItemId = data.nextItemId;
    } catch (error) {
        taskStorageBlocked = true;
        taskWarning("業務データを読み込めませんでした。既存データ保護のため業務の保存を停止しています。");
    }
}
function saveTasks() {
    if (taskStorageBlocked) return false;
    try {
        localStorage.setItem(TASK_KEY, JSON.stringify({version:1,nextItemId:nextTaskItemId,tasks:tasks.map(({id,items})=>({id,items}))}));
        taskWarning(""); return true;
    } catch (error) { taskWarning("業務データを保存できませんでした。変更が失われる可能性があります。"); return false; }
}
function isTask(entry) { return tasks.includes(entry); }
function findEntry(id) { return rooms.find(r=>r.id===id) || tasks.find(t=>t.id===id); }
function saveEntry(entry) { return isTask(entry) ? saveTasks() : saveData(); }
function renderTaskMenus() {
    for (const group of new Set(tasks.map(t=>t.group))) $(group+"-menu").replaceChildren();
    for (const task of tasks) {
        const card=makeButton("","room-card menu-card",()=>navigate("check-screen",task.id));
        const name=document.createElement("span"); name.className="room-name"; name.textContent=task.name;
        const status=document.createElement("span"); status.className="room-status";
        const p=getRoomProgress(task);
        status.textContent=p.total ? `${p.completed} / ${p.total} 項目完了` : "未登録";
        status.classList.toggle("completed",p.isCompleted);
        const arrow=document.createElement("span"); arrow.className="menu-arrow"; arrow.textContent="›"; arrow.setAttribute("aria-hidden","true");
        card.append(name,status,arrow); $(task.group+"-menu").append(card);
    }
}
function showMenu() { renderTaskMenus(); showScreen("menu-screen"); }
function storageWarning(message) {
    $("storage-warning").hidden = !message;
    $("storage-warning").textContent = message;
}
function saveData() {
    if (storageBlocked) return false;
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify({version:1,rooms,nextRoomId,nextItemId}));
        storageWarning("");
        return true;
    } catch (error) {
        storageWarning("保存できませんでした。画面を閉じると変更が失われる可能性があります。");
        return false;
    }
}
function loadData() {
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw === null) { saveData(); return; }
        const data = JSON.parse(raw);
        const roomIds = new Set(), itemIds = new Set();
        const valid = data && data.version === 1 && Array.isArray(data.rooms) &&
            Number.isSafeInteger(data.nextRoomId) && data.nextRoomId >= 11 &&
            Number.isSafeInteger(data.nextItemId) && data.nextItemId >= 1 &&
            data.rooms.every(room => {
                if (!room || typeof room.id !== "string" || !/^room-\d+$/.test(room.id) || roomIds.has(room.id) ||
                    Number(room.id.slice(5)) >= data.nextRoomId || typeof room.name !== "string" || !room.name.trim() || !Array.isArray(room.items)) return false;
                roomIds.add(room.id);
                return room.items.every(item => {
                    if (!item || typeof item.id !== "string" || !/^item-\d+$/.test(item.id) || itemIds.has(item.id) ||
                        Number(item.id.slice(5)) >= data.nextItemId || typeof item.name !== "string" || !item.name.trim() || typeof item.checked !== "boolean") return false;
                    itemIds.add(item.id); return true;
                });
            });
        if (!valid) throw new Error("Invalid saved data");
        rooms = data.rooms; nextRoomId = data.nextRoomId; nextItemId = data.nextItemId;
    } catch (error) {
        storageBlocked = true;
        storageWarning("保存データを読み込めませんでした。既存データを保護するため、今回は自動保存を停止しています。変更は保存されません。");
    }
}
function resetRoom() {
    const room = activeRoom();
    if (!room || !room.items.some(item => item.checked)) return;
    if (!window.confirm(`「${room.name}」のチェック状態をすべて解除しますか？\n登録済みの点検項目は残ります。`)) return;
    room.items.forEach(item => item.checked = false);
    saveEntry(room); renderChecklist(room);
}
function resetAll() {
    if (!rooms.some(room => room.items.some(item => item.checked))) return;
    if (!window.confirm("全部屋のチェック状態を解除しますか？\n登録済みの部屋・点検項目は残ります。")) return;
    rooms.forEach(room => room.items.forEach(item => item.checked = false));
    saveData(); showHome();
}

function getRoomProgress(room) {
    const total = room.items.length;
    const completed = room.items.filter(item=>item.checked).length;
    return {total,completed,isCompleted:total>0 && completed===total};
}
function makeButton(text,className,action) {
    const button=document.createElement("button");
    button.type="button"; button.className=className; button.textContent=text;
    button.addEventListener("click",action); return button;
}
// 画面遷移とブラウザ履歴を同期する（保存データとは独立）。
function navigate(screen, roomId = null) {
    if (screen === "check-screen" || screen === "items-screen") {
        if (!findEntry(roomId)) return;
    }
    const state = {workcheck: true, navigationVersion: 2, screen, roomId};
    history.pushState(state, "");
    restoreScreen(state);
}
function restoreScreen(state) {
    const room = findEntry(state?.roomId);
    if (state?.workcheck === true && state.navigationVersion === 2) {
        if (state.screen === "menu-screen") { activeRoomId = null; showMenu(); return; }
        if (state.screen === "manage-screen") { activeRoomId = null; showManage(); return; }
        if (room && state.screen === "check-screen") { showChecklist(room.id); return; }
        if (room && state.screen === "items-screen") { activeRoomId = room.id; showItems(); return; }
    }
    activeRoomId = null;
    if (state?.navigationVersion === 2 && state.screen !== "menu-screen") showHome();
    else showMenu();
}
function showScreen(screen) {
    ["menu-screen","home-screen","check-screen","manage-screen","items-screen"].forEach(id=>$(id).hidden=id!==screen);
    window.scrollTo(0,0);
}
function showHome() { renderRooms(); renderOverallProgress(); showScreen("home-screen"); }
function renderRooms() {
    const list=$("room-list"); list.replaceChildren();
    if (!rooms.length) { list.textContent="部屋が登録されていません。"; return; }
    rooms.forEach(room=>{
        const progress=getRoomProgress(room);
        const card=makeButton("","room-card",()=>navigate("check-screen", room.id));
        card.dataset.roomId=room.id;
        const name=document.createElement("span"); name.className="room-name"; name.textContent=room.name;
        const status=document.createElement("span"); status.className="room-status";
        if (!progress.total) status.textContent="未登録";
        else if (progress.isCompleted) {status.textContent=`点検完了（${progress.completed} / ${progress.total}）`;status.classList.add("completed");}
        else status.textContent=`${progress.completed} / ${progress.total} 項目完了`;
        card.append(name,status); list.append(card);
    });
}
function renderOverallProgress() {
    $("reset-all").disabled = !rooms.some(room => room.items.some(item => item.checked));
    const completed=rooms.filter(room=>getRoomProgress(room).isCompleted).length;
    $("overall-progress").textContent=`${completed} / ${rooms.length} 部屋完了`;
    $("overall-progress-bar").style.width=`${rooms.length?completed/rooms.length*100:0}%`;
}
function activeRoom() { return findEntry(activeRoomId); }
function showChecklist(id) {
    const room=findEntry(id); if (!room) return;
    activeRoomId=id;
    renderChecklist(room);
    showScreen("check-screen");
}
function renderChecklist(room) {
    $("check-title").textContent=isTask(room)?`${room.label}｜${room.name}`:room.name;
    $("back-list").textContent=isTask(room)?"← 業務メニュー":"← 部屋一覧";
    $("reset-room").textContent=isTask(room)?"この業務をリセット":"この部屋をリセット";
    $("reset-room").disabled = !room.items.some(item => item.checked);
    const progress=getRoomProgress(room);
    const summary=$("check-content"); summary.replaceChildren();
    const label=document.createElement("p"); label.className="check-progress";
    label.textContent=!progress.total?"未登録":`${progress.completed} / ${progress.total} 項目完了${progress.isCompleted?" ／ 点検完了":""}`;
    if(progress.isCompleted)label.classList.add("completed");
    const track=document.createElement("div");track.className="progress-track";
    const bar=document.createElement("div");bar.className="progress-bar";
    bar.style.width=`${progress.total?progress.completed/progress.total*100:0}%`;
    track.append(bar);summary.append(label,track);
    const list=$("check-list");list.replaceChildren();
    if(!room.items.length){list.textContent="点検項目管理から項目を登録してください。";return;}
    room.items.forEach(item=>{
        const button=makeButton("","check-row",()=>{
            item.checked=!item.checked;saveEntry(room);renderChecklist(room);
            [...list.children].find(el=>el.dataset.itemId===item.id)?.focus({preventScroll:true});
        });
        button.dataset.itemId=item.id;button.setAttribute("aria-pressed",String(item.checked));
        button.classList.toggle("checked",item.checked);
        const mark=document.createElement("span");mark.className="check-mark";mark.textContent=item.checked?"✓":"";mark.setAttribute("aria-hidden","true");
        const name=document.createElement("span");name.className="check-name";name.textContent=item.name;
        button.append(mark,name);list.append(button);
    });
}
function showItems() {
    const room=activeRoom();if(!room)return;
    $("items-title").textContent=`${isTask(room)?room.label+"｜":""}${room.name}｜点検項目管理`;
    $("items-message").textContent="";$("item-name-input").value="";
    renderItems();showScreen("items-screen");
}
function renderItems() {
    const room=activeRoom();if(!room)return;
    const list=$("items-list");list.replaceChildren();
    if(!room.items.length){list.textContent="点検項目は未登録です。";return;}
    room.items.forEach(item=>{
        const row=document.createElement("div");row.className="manage-row";row.dataset.roomId=item.id;
        const handle=makeButton("⠿","drag-handle",()=>{});
        handle.setAttribute("aria-label",`${item.name}を並べ替え（上下キーも使用可）`);
        handle.addEventListener("pointerdown",event=>startDrag(event,row,handle,room.items,list,renderItems,"items-message"));
        handle.addEventListener("keydown",event=>{
            if(!["ArrowUp","ArrowDown"].includes(event.key))return;
            event.preventDefault();const index=room.items.indexOf(item), target=index+(event.key==="ArrowUp"?-1:1);
            if(target<0||target>=room.items.length)return;
            [room.items[index],room.items[target]]=[room.items[target],room.items[index]];
            saveEntry(room);renderItems();[...list.children].find(el=>el.dataset.roomId===item.id)?.querySelector(".drag-handle").focus();
        });
        const name=document.createElement("span");name.className="manage-name";name.textContent=item.name;
        const edit=makeButton("編集","secondary",()=>{
            const value=window.prompt("点検項目名を入力してください。",item.name);if(value===null)return;
            const name=validName(value);if(!name){$("items-message").textContent="空白の項目名は登録できません。";return;}
            item.name=name;saveEntry(room);renderItems();$("items-message").textContent="項目名を変更しました。";
        });
        const remove=makeButton("削除","danger",()=>{
            if(!window.confirm(`「${item.name}」を削除しますか？`))return;
            room.items.splice(room.items.indexOf(item),1);saveEntry(room);renderItems();$("items-message").textContent="点検項目を削除しました。";
        });
        edit.setAttribute("aria-label",`${item.name}の名称変更`);remove.setAttribute("aria-label",`${item.name}の削除`);
        row.append(handle,name,edit,remove);list.append(row);
    });
}
function addItem(event){
    event.preventDefault();const room=activeRoom();if(!room)return;
    const input=$("item-name-input"),name=validName(input.value);
    if(!name){$("items-message").textContent="点検項目名を入力してください。";return;}
    room.items.push({id:isTask(room)?`task-item-${nextTaskItemId++}`:`item-${nextItemId++}`,name,checked:false});
    input.value="";saveEntry(room);renderItems();$("items-message").textContent=`${name}を追加しました。`;
}
function showManage() {
    $("manage-message").textContent="";
    renderManageList(); showScreen("manage-screen");
}
function renderManageList() {
    const list=$("manage-list"); list.replaceChildren();
    if (!rooms.length) { list.textContent="部屋が登録されていません。"; return; }
    rooms.forEach(room=>{
        const row=document.createElement("div"); row.className="manage-row"; row.dataset.roomId=room.id;
        const handle=makeButton("⠿","drag-handle",()=>{});
        handle.setAttribute("aria-label",`${room.name}を並べ替え（上下キーも使用可）`);
        handle.addEventListener("pointerdown",event=>startDrag(event,row,handle));
        handle.addEventListener("keydown",event=>{
            if (!['ArrowUp','ArrowDown'].includes(event.key)) return;
            event.preventDefault();
            const index=rooms.indexOf(room), target=index+(event.key==='ArrowUp'?-1:1);
            if (target<0 || target>=rooms.length) return;
            [rooms[index],rooms[target]]=[rooms[target],rooms[index]];
            saveData();renderManageList();
            [...list.children].find(el=>el.dataset.roomId===room.id)?.querySelector('.drag-handle').focus();
        });
        const name=document.createElement("span"); name.className="manage-name"; name.textContent=room.name;
        const edit=makeButton("編集","secondary",()=>renameRoom(room));
        const remove=makeButton("削除","danger",()=>deleteRoom(room));
        edit.setAttribute("aria-label",`${room.name}の名称変更`);
        remove.setAttribute("aria-label",`${room.name}の削除`);
        row.append(handle,name,edit,remove);list.append(row);
    });
}
function validName(value) { return value.trim(); }
function addRoom(event) {
    event.preventDefault();
    const input=$("room-name-input"), name=validName(input.value);
    if (!name) {$("manage-message").textContent="部屋名を入力してください。";return;}
    rooms.push({id:`room-${String(nextRoomId++).padStart(3,"0")}`,name,items:[]});
    input.value=""; saveData();renderManageList(); $("manage-message").textContent=`${name}を追加しました。`;
}
function renameRoom(room) {
    const value=window.prompt("部屋名を入力してください。",room.name);
    if (value===null) return;
    const name=validName(value);
    if (!name) {$("manage-message").textContent="空白の部屋名は登録できません。";return;}
    room.name=name;saveData();renderManageList();$("manage-message").textContent="部屋名を変更しました。";
}
function deleteRoom(room) {
    if (!window.confirm(`「${room.name}」を削除しますか？\n登録されている点検項目も削除されます。`)) return;
    rooms.splice(rooms.indexOf(room),1);saveData();renderManageList();$("manage-message").textContent=`${room.name}を削除しました。`;
}
// Pointer Events: マウス・タッチの共通ドラッグ処理
function startDrag(event,row,handle,collection=rooms,list=$("manage-list"),render=renderManageList,messageId="manage-message") {
    if (!event.isPrimary || event.button!==0) return;
    event.preventDefault();
    const pointerId=event.pointerId, sourceId=row.dataset.roomId;
    let target=null, after=false, moved=false, lastY=event.clientY, frame=0;
    handle.setPointerCapture(pointerId);
    row.classList.add("dragging");
    function clearMark() { if (target) target.classList.remove("drop-before","drop-after"); }
    function updateTarget(y) {
        clearMark();
        const candidates=[...list.children].filter(el=>el!==row);
        target=candidates.find(el=>y<el.getBoundingClientRect().bottom)||candidates.at(-1)||null;
        if (target) {const rect=target.getBoundingClientRect();after=y>(rect.top+rect.bottom)/2;target.classList.add(after?"drop-after":"drop-before");}
    }
    function scrollLoop() {
        if (moved) {
            const delta=lastY<70?-12:lastY>window.innerHeight-70?12:0;
            if (delta) {window.scrollBy(0,delta);updateTarget(lastY);}
        }
        frame=requestAnimationFrame(scrollLoop);
    }
    function move(e) {
        if(e.pointerId!==pointerId)return;
        lastY=e.clientY;
        if(!moved && Math.abs(lastY-event.clientY)<5)return;
        moved=true;updateTarget(lastY);
    }
    function finish(e) {
        if(e.pointerId!==pointerId)return;
        if(e.type==='pointerup' && moved)updateTarget(e.clientY);
        const targetId=target?.dataset.roomId;
        clearMark();row.classList.remove("dragging");cancelAnimationFrame(frame);
        handle.removeEventListener('pointermove',move);handle.removeEventListener('pointerup',finish);handle.removeEventListener('pointercancel',finish);handle.removeEventListener('lostpointercapture',finish);
        if(handle.hasPointerCapture(pointerId))handle.releasePointerCapture(pointerId);
        if(e.type!=='pointerup'||!moved||!targetId)return;
        const sourceIndex=collection.findIndex(item=>item.id===sourceId);
        if(sourceIndex<0 || !collection.some(item=>item.id===targetId))return;
        const [item]=collection.splice(sourceIndex,1);
        const targetIndex=collection.findIndex(item=>item.id===targetId);
        collection.splice(targetIndex+(after?1:0),0,item);
        if (collection === activeRoom()?.items) saveEntry(activeRoom()); else saveData();render();$(messageId).textContent="並び順を変更しました。";
    }
    handle.addEventListener('pointermove',move);handle.addEventListener('pointerup',finish);handle.addEventListener('pointercancel',finish);handle.addEventListener('lostpointercapture',finish);
    frame=requestAnimationFrame(scrollLoop);
}
// 早番・遅番それぞれの担当表示を独立して切り替える。
for (const shift of ["early", "late"]) {
    const group = $(`${shift}-menu`);
    const buttons = [...group.querySelectorAll(".shift-tab")];
    for (const button of buttons) {
        button.addEventListener("click", () => {
            for (const tab of buttons) {
                const selected = tab === button;
                tab.setAttribute("aria-pressed", String(selected));
                $(tab.getAttribute("aria-controls")).hidden = !selected;
            }
        });
    }
}
$("open-rooms").addEventListener("click",()=>navigate("home-screen"));
$("back-menu").addEventListener("click",()=>history.back());
$("manage-rooms").addEventListener("click",()=>navigate("manage-screen"));
$("add-room-form").addEventListener("submit",addRoom);
document.querySelectorAll("[data-home]").forEach(button=>button.addEventListener("click",()=>history.back()));
$("manage-items").addEventListener("click",()=>navigate("items-screen", activeRoomId));
$("back-check").addEventListener("click",()=>history.back());
$("add-item-form").addEventListener("submit",addItem);
$("reset-room").addEventListener("click",resetRoom);
$("reset-all").addEventListener("click",resetAll);
loadData();
loadTasks();
// 旧版の履歴を新しいトップページに置き換える。新版の再読み込みでは現在位置を維持する。
if (history.state?.workcheck !== true || history.state?.navigationVersion !== 2) {
    history.replaceState({workcheck: true, navigationVersion: 2, screen: "menu-screen", roomId: null}, "");
}
restoreScreen(history.state);
window.addEventListener("popstate", event => restoreScreen(event.state));

// PWA: HTTPS または localhost で登録する。
if ('serviceWorker' in navigator && window.isSecureContext) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('./sw.js').catch(error => {
            console.warn('WorkCheck: Service Worker registration failed', error);
        });
    });
}
