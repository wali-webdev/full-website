/* ============================================================
   GLOW & BLOOM — ADMIN CATEGORIES
   ============================================================ */

if (requireAuth()) {
  document.getElementById('sidebarSlot').outerHTML = renderSidebar('categories.html');
  loadCategories();
  document.getElementById('categoryForm').addEventListener('submit', saveCategory);
}

async function loadCategories() {
  const wrap = document.getElementById('categoriesWrap');
  try {
    const list = await adminFetch('/api/categories');
    if (!list.length) {
      wrap.innerHTML = '<p style="padding:40px;text-align:center;color:var(--ink-soft);">No categories yet.</p>';
      return;
    }
    wrap.innerHTML = `
      <table>
        <thead><tr><th>Name</th><th>Slug</th><th>Sort Order</th><th></th></tr></thead>
        <tbody>
          ${list.map(c => `
            <tr>
              <td><strong>${esc(c.name)}</strong></td>
              <td style="color:var(--ink-soft);font-size:0.85rem;">${esc(c.slug)}</td>
              <td>${c.sort_order}</td>
              <td style="white-space:nowrap;">
                <button class="btn btn-outline btn-sm" onclick='openCategoryModal(${JSON.stringify(c).replace(/'/g,"&#39;")})'>Edit</button>
                <button class="btn btn-danger btn-sm" onclick="deleteCategory('${esc(c.id)}')">Delete</button>
              </td>
            </tr>`).join('')}
        </tbody>
      </table>`;
  } catch (e) { wrap.innerHTML = `<p style="padding:20px;color:var(--danger);">${esc(e.message)}</p>`; }
}

function openCategoryModal(c = null) {
  document.getElementById('catId').value = c?.id || '';
  document.getElementById('catName').value = c?.name || '';
  document.getElementById('catOrder').value = c?.sort_order ?? 0;
  document.getElementById('catModalTitle').textContent = c ? 'Edit Category' : 'Add Category';
  document.getElementById('categoryModal').classList.add('open');
}
function closeCategoryModal() { document.getElementById('categoryModal').classList.remove('open'); }

async function saveCategory(e) {
  e.preventDefault();
  const id = document.getElementById('catId').value;
  const btn = document.getElementById('saveCatBtn');
  btn.disabled = true;
  const body = {
    name: document.getElementById('catName').value.trim(),
    sort_order: Number(document.getElementById('catOrder').value) || 0
  };
  try {
    if (id) await adminFetch('/api/categories/' + id, { method: 'PUT', body: JSON.stringify(body) });
    else await adminFetch('/api/categories', { method: 'POST', body: JSON.stringify(body) });
    toast(id ? 'Category updated' : 'Category created');
    closeCategoryModal();
    loadCategories();
  } catch (ex) { toast(ex.message, 'error'); }
  finally { btn.disabled = false; }
}

async function deleteCategory(id) {
  if (!confirm('Delete this category? Products in it will become uncategorized.')) return;
  try {
    await adminFetch('/api/categories/' + id, { method: 'DELETE' });
    toast('Category deleted');
    loadCategories();
  } catch (e) { toast(e.message, 'error'); }
}