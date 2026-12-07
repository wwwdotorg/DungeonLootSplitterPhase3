// Find the page controls and keep references to the loot list.
const button1 = document.getElementById('addLoot');
const button2 = document.getElementById('splitLoot');
const resetButton = document.getElementById('resetAll');
const partyInput = document.getElementById('partyNumber');
const results = document.getElementById('results');
const splitResults = document.getElementById('splitResults');


const STORAGE_KEY = "lootSplitterState";

// Keep loot outside the click handlers so it remains available between clicks.
const loot = [];
let partySize = 1;

// Calls the addLoot function when the Add Loot button is clicked.
button1.addEventListener('click', addLoot);
button2.addEventListener('click', updateUI);
resetButton.addEventListener('click', resetAll);
partyInput.addEventListener('input', handlePartyChange);

restoreState();
updateUI();
function saveState(){
    const state = {
        loot: loot,
        partySize: partySize
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}
function restoreState(){
    let savedState;
    try {
        // Missing or malformed saved data falls back to the default state.
        savedState = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
    } catch {
        savedState = null;
    }

    // Keep the input synchronized with the default or restored party size.
    if (!savedState || typeof savedState !== 'object') {
        partyInput.value = String(partySize);
        return;
    }

    // Restore only a positive whole-number party size.
    if (Number.isInteger(savedState.partySize) && savedState.partySize > 0) {
        partySize = savedState.partySize;
    }
    partyInput.value = String(partySize);

    if (!Array.isArray(savedState.loot)) {
        return;
    }

    // Validate entries individually so one bad item does not discard valid loot.
    for (let index = 0; index < savedState.loot.length; index++) {
        const item = savedState.loot[index];
        if (
            item &&
            typeof item.name === 'string' &&
            item.name.trim() !== '' &&
            Number.isFinite(item.value) &&
            item.value > 0 &&
            Number.isInteger(item.quantity) &&
            item.quantity > 0
        ) {
            loot.push({
                name: item.name,
                value: item.value,
                quantity: item.quantity
            });
        }
    }
}

function handlePartyChange() {
    const enteredParty = Number(partyInput.value);
    if (Number.isInteger(enteredParty) && enteredParty >= 1) {
        partySize = enteredParty;
        saveState();
    }
    updateUI();
}
function addLoot(){
    let materialInput = document.getElementById("lootName").value;
    let lootQuantity = Number(
        document.getElementById("lootQuantity").value
    );
    // Make names case-insensitive by converting them to lowercase.
    materialInput = materialInput.toLowerCase();

    if(materialInput === 'done' && loot.length === 0){
        document.getElementById("output1").innerText =
            'Must insert at least 1 item';
        return;
    }

    if(materialInput === ''){
        document.getElementById("output1").innerText =
            'Cannot allow an empty item name';
        return;
    }

    if(!Number.isInteger(lootQuantity) || lootQuantity <= 0){
        document.getElementById("output1").innerText =
            'Cannot allow a quantity value that isn\'t a whole number';
        return;
    }

    let valueInput = parseInt(
        document.getElementById("lootValue").value
    );

    // Validate the value before changing the loot list.
    if(isNaN(valueInput) || valueInput <= 0){
        document.getElementById("output1").innerText =
            "Please enter a valid positive number.";
        return;
    }

    document.getElementById("output1").innerText = "";

    // Combine duplicate item values instead of creating duplicate entries.
    let dupeCheck = false;
    for(let i = 0; i < loot.length; i++){
        if(loot[i].name === materialInput){
            valueInput += loot[i].value;
            lootQuantity += loot[i].quantity;
            loot[i] = { name: materialInput, value: valueInput, quantity: lootQuantity};
            dupeCheck = true;
            break;
        }
    }

    if(dupeCheck === false){
        loot.push({ name: materialInput, value: valueInput, quantity: lootQuantity });
    }

    // Sort the loot array from highest value to lowest value.
    for(let i = 0; i < loot.length - 1; i++){
        for(let j = i + 1; j < loot.length; j++){
            if(loot[i].value < loot[j].value){
                const temp = loot[i];
                loot[i] = loot[j];
                loot[j] = temp;
            }
        }
    }

    saveState();
    updateUI();
    document.getElementById('lootName').value = '';
    document.getElementById('lootValue').value = '';
}

function updateUI(){
    let lootRows = document.getElementById("lootRows");
    const noLootMessage = document.getElementById('noLootMessage');

    // Rebuild the visible loot list from the current array.
    lootRows.innerHTML = "";

    // Hide the split summary until there is loot to divide.
    if(loot.length === 0){
        noLootMessage.classList.remove('hidden');
        results.classList.add('hidden');
        splitResults.classList.add('hidden');
        button2.disabled = true;
        document.getElementById('totalLoot').innerText = '0.00';
        document.getElementById('splitTotal').innerText = '';
        document.getElementById('output5').innerText = '';
        return;
    }

    noLootMessage.classList.add('hidden');
    results.classList.remove('hidden');

    // Render each item and total its value multiplied by its quantity.
    let totalValue = 0;
    for(let i = 0; i < loot.length; i++){
        let row = document.createElement("div");
        row.className = 'loot-row';
        let nameCell = document.createElement("div");
        nameCell.className = "loot-cell";
        nameCell.innerText = loot[i].name;
        let valueCell = document.createElement("div");
        valueCell.className = "loot-cell";
        valueCell.innerText = loot[i].value.toFixed(2);
        let quantityCell = document.createElement("div");
        quantityCell.className = "loot-cell";
        quantityCell.innerText = loot[i].quantity;
        let actionCell = document.createElement("div");
        actionCell.className = "loot-cell loot-actions";
        let removeBtn = document.createElement("button");
        removeBtn.innerText = "Remove";
        removeBtn.addEventListener("click", function () {
            removeLoot(i);
        });
        actionCell.appendChild(removeBtn);
        row.appendChild(nameCell);
        row.appendChild(valueCell);
        row.appendChild(quantityCell);
        row.appendChild(actionCell);
        lootRows.appendChild(row);
        totalValue += loot[i].value * loot[i].quantity;
    }

    document.getElementById('totalLoot').innerText = totalValue.toFixed(2);

    // A positive whole-number party size is required for an equal split.
    const partyNumber = Number(partyInput.value);
    if(!Number.isInteger(partyNumber) || partyNumber <= 0){
        splitResults.classList.add('hidden');
        button2.disabled = true;
        document.getElementById('splitTotal').innerText = '';
        document.getElementById('output5').innerText = '';
        return;
    }

    // Show the total and each member's equal share.
    button2.disabled = false;
    document.getElementById('splitTotal').innerText = totalValue.toFixed(2);
    document.getElementById('output5').innerText =
        (totalValue / partyNumber).toFixed(2);
    splitResults.classList.remove('hidden');
}

function removeLoot(index){
    loot.splice(index, 1);
    saveState();
    updateUI();
}

function resetAll(){
    loot.length = 0;
    partySize = 1;
    partyInput.value = String(partySize);
    localStorage.removeItem(STORAGE_KEY);
    document.getElementById('lootName').value = '';
    document.getElementById('lootValue').value = '';
    document.getElementById('lootQuantity').value = '';
    document.getElementById('output1').innerText = '';
    updateUI();
}
