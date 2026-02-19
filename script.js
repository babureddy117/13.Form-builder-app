// State
let formFields = [];
let currentEditingField = null;
let draggedElement = null;

// DOM Elements
const formContainer = document.getElementById('formContainer');
const editModal = document.getElementById('editModal');
const closeModal = document.getElementById('closeModal');
const saveBtn = document.getElementById('saveBtn');
const cancelBtn = document.getElementById('cancelBtn');
const fieldLabel = document.getElementById('fieldLabel');
const fieldPlaceholder = document.getElementById('fieldPlaceholder');
const fieldRequired = document.getElementById('fieldRequired');
const fieldOptions = document.getElementById('fieldOptions');
const optionsGroup = document.getElementById('optionsGroup');
const previewBtn = document.getElementById('previewBtn');
const exportBtn = document.getElementById('exportBtn');
const importBtn = document.getElementById('importBtn');
const resetBtn = document.getElementById('resetBtn');
const importFile = document.getElementById('importFile');

// Initialize
loadFromStorage();
setupDragAndDrop();
setupEventListeners();

function setupEventListeners() {
    closeModal.addEventListener('click', hideModal);
    cancelBtn.addEventListener('click', hideModal);
    saveBtn.addEventListener('click', saveFieldEdit);
    previewBtn.addEventListener('click', togglePreview);
    exportBtn.addEventListener('click', exportForm);
    importBtn.addEventListener('click', () => importFile.click());
    importFile.addEventListener('change', importForm);
    resetBtn.addEventListener('click', resetForm);
}

function setupDragAndDrop() {
    const fieldItems = document.querySelectorAll('.field-item');
    
    fieldItems.forEach(item => {
        item.addEventListener('dragstart', handleDragStart);
        item.addEventListener('dragend', handleDragEnd);
    });

    formContainer.addEventListener('dragover', handleDragOver);
    formContainer.addEventListener('drop', handleDrop);
    formContainer.addEventListener('dragleave', handleDragLeave);
}

function handleDragStart(e) {
    draggedElement = e.target;
    e.dataTransfer.effectAllowed = 'copy';
    e.dataTransfer.setData('text/html', e.target.innerHTML);
    e.dataTransfer.setData('fieldType', e.target.dataset.type);
}

function handleDragEnd(e) {
    e.target.style.opacity = '1';
}

function handleDragOver(e) {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'copy';
    formContainer.classList.add('drag-over');
}

function handleDragLeave(e) {
    if (e.target === formContainer) {
        formContainer.classList.remove('drag-over');
    }
}

function handleDrop(e) {
    e.preventDefault();
    formContainer.classList.remove('drag-over');
    
    const fieldType = e.dataTransfer.getData('fieldType');
    if (fieldType) {
        addField(fieldType);
    }
}

function addField(type) {
    const field = {
        id: Date.now(),
        type: type,
        label: getDefaultLabel(type),
        placeholder: getDefaultPlaceholder(type),
        required: false,
        options: type === 'select' || type === 'radio' || type === 'checkbox' ? ['Option 1', 'Option 2', 'Option 3'] : []
    };
    
    formFields.push(field);
    renderForm();
    saveToStorage();
}

function getDefaultLabel(type) {
    const labels = {
        text: 'Text Input',
        email: 'Email Address',
        password: 'Password',
        number: 'Number',
        textarea: 'Message',
        select: 'Select Option',
        radio: 'Choose One',
        checkbox: 'Select All That Apply',
        date: 'Date',
        file: 'Upload File',
        submit: 'Submit'
    };
    return labels[type] || 'Field';
}

function getDefaultPlaceholder(type) {
    const placeholders = {
        text: 'Enter text...',
        email: 'Enter email...',
        password: 'Enter password...',
        number: 'Enter number...',
        textarea: 'Enter your message...',
        date: 'Select date...',
        file: 'Choose file...'
    };
    return placeholders[type] || '';
}

function renderForm() {
    if (formFields.length === 0) {
        formContainer.innerHTML = '<div class="empty-state"><p>🎯 Drag and drop fields here to build your form</p></div>';
        return;
    }

    formContainer.innerHTML = formFields.map(field => createFieldHTML(field)).join('');
    attachFieldEvents();
}

function createFieldHTML(field) {
    let inputHTML = '';
    
    switch(field.type) {
        case 'textarea':
            inputHTML = `<textarea class="field-input" placeholder="${field.placeholder}" ${field.required ? 'required' : ''}></textarea>`;
            break;
        case 'select':
            inputHTML = `<select class="field-input" ${field.required ? 'required' : ''}>
                ${field.options.map(opt => `<option>${opt}</option>`).join('')}
            </select>`;
            break;
        case 'radio':
            inputHTML = `<div class="radio-group">
                ${field.options.map((opt, i) => `
                    <div class="radio-option">
                        <input type="radio" name="radio-${field.id}" id="radio-${field.id}-${i}" ${field.required ? 'required' : ''}>
                        <label for="radio-${field.id}-${i}">${opt}</label>
                    </div>
                `).join('')}
            </div>`;
            break;
        case 'checkbox':
            inputHTML = `<div class="checkbox-group">
                ${field.options.map((opt, i) => `
                    <div class="checkbox-option">
                        <input type="checkbox" id="checkbox-${field.id}-${i}" ${field.required ? 'required' : ''}>
                        <label for="checkbox-${field.id}-${i}">${opt}</label>
                    </div>
                `).join('')}
            </div>`;
            break;
        case 'submit':
            inputHTML = `<button type="submit" class="btn btn-primary" style="width: 100%;">${field.label}</button>`;
            break;
        default:
            inputHTML = `<input type="${field.type}" class="field-input" placeholder="${field.placeholder}" ${field.required ? 'required' : ''}>`;
    }

    return `
        <div class="form-field" data-id="${field.id}" draggable="true">
            <div class="field-header">
                <div class="field-label">
                    ${field.label}
                    ${field.required ? '<span class="field-required">*</span>' : ''}
                </div>
                <div class="field-actions">
                    <button class="field-btn" onclick="editField(${field.id})" title="Edit">✏️</button>
                    <button class="field-btn" onclick="duplicateField(${field.id})" title="Duplicate">📋</button>
                    <button class="field-btn" onclick="deleteField(${field.id})" title="Delete">🗑️</button>
                </div>
            </div>
            ${inputHTML}
        </div>
    `;
}

function attachFieldEvents() {
    const fields = document.querySelectorAll('.form-field');
    fields.forEach(field => {
        field.addEventListener('dragstart', handleFieldDragStart);
        field.addEventListener('dragover', handleFieldDragOver);
        field.addEventListener('drop', handleFieldDrop);
        field.addEventListener('dragend', handleFieldDragEnd);
    });
}

function handleFieldDragStart(e) {
    e.stopPropagation();
    draggedElement = e.target;
    e.target.classList.add('dragging');
}

function handleFieldDragOver(e) {
    e.preventDefault();
    const afterElement = getDragAfterElement(formContainer, e.clientY);
    const dragging = document.querySelector('.dragging');
    if (afterElement == null) {
        formContainer.appendChild(dragging);
    } else {
        formContainer.insertBefore(dragging, afterElement);
    }
}

function handleFieldDrop(e) {
    e.stopPropagation();
    reorderFields();
}

function handleFieldDragEnd(e) {
    e.target.classList.remove('dragging');
}

function getDragAfterElement(container, y) {
    const draggableElements = [...container.querySelectorAll('.form-field:not(.dragging)')];
    
    return draggableElements.reduce((closest, child) => {
        const box = child.getBoundingClientRect();
        const offset = y - box.top - box.height / 2;
        
        if (offset < 0 && offset > closest.offset) {
            return { offset: offset, element: child };
        } else {
            return closest;
        }
    }, { offset: Number.NEGATIVE_INFINITY }).element;
}

function reorderFields() {
    const fieldElements = document.querySelectorAll('.form-field');
    const newOrder = [];
    
    fieldElements.forEach(el => {
        const id = parseInt(el.dataset.id);
        const field = formFields.find(f => f.id === id);
        if (field) newOrder.push(field);
    });
    
    formFields = newOrder;
    saveToStorage();
}

function editField(id) {
    const field = formFields.find(f => f.id === id);
    if (!field) return;
    
    currentEditingField = field;
    fieldLabel.value = field.label;
    fieldPlaceholder.value = field.placeholder;
    fieldRequired.checked = field.required;
    
    if (field.type === 'select' || field.type === 'radio' || field.type === 'checkbox') {
        optionsGroup.classList.remove('hidden');
        fieldOptions.value = field.options.join('\n');
    } else {
        optionsGroup.classList.add('hidden');
    }
    
    editModal.classList.remove('hidden');
}

function saveFieldEdit() {
    if (!currentEditingField) return;
    
    currentEditingField.label = fieldLabel.value;
    currentEditingField.placeholder = fieldPlaceholder.value;
    currentEditingField.required = fieldRequired.checked;
    
    if (currentEditingField.type === 'select' || currentEditingField.type === 'radio' || currentEditingField.type === 'checkbox') {
        currentEditingField.options = fieldOptions.value.split('\n').filter(opt => opt.trim());
    }
    
    renderForm();
    saveToStorage();
    hideModal();
}

function duplicateField(id) {
    const field = formFields.find(f => f.id === id);
    if (!field) return;
    
    const newField = { ...field, id: Date.now() };
    formFields.push(newField);
    renderForm();
    saveToStorage();
}

function deleteField(id) {
    formFields = formFields.filter(f => f.id !== id);
    renderForm();
    saveToStorage();
}

function hideModal() {
    editModal.classList.add('hidden');
    currentEditingField = null;
}

function togglePreview() {
    alert('Preview mode: This would show the form in a clean preview without edit buttons');
}

function exportForm() {
    const json = JSON.stringify(formFields, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'form-structure.json';
    a.click();
}

function importForm(e) {
    const file = e.target.files[0];
    if (!file) return;
    
    const reader = new FileReader();
    reader.onload = (event) => {
        try {
            formFields = JSON.parse(event.target.result);
            renderForm();
            saveToStorage();
        } catch (error) {
            alert('Invalid JSON file');
        }
    };
    reader.readAsText(file);
}

function resetForm() {
    if (confirm('Are you sure you want to reset the form? This will delete all fields.')) {
        formFields = [];
        renderForm();
        saveToStorage();
    }
}

function saveToStorage() {
    localStorage.setItem('formFields', JSON.stringify(formFields));
}

function loadFromStorage() {
    const saved = localStorage.getItem('formFields');
    if (saved) {
        formFields = JSON.parse(saved);
        renderForm();
    }
}
