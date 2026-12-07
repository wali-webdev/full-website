/* ============================================================
   GLOW & BLOOM — ADMIN SETTINGS
   ============================================================ */

if (requireAuth()) {
  document.getElementById('sidebarSlot').outerHTML = renderSidebar('settings.html');
  loadSettings();
  document.getElementById('settingsForm').addEventListener('submit', saveSettings);
}

async function loadSettings() {
  try {
    const s = await adminFetch('/api/settings');
    document.getElementById('sStoreName').value = s.store_name || '';
    document.getElementById('sWhatsapp').value = s.whatsapp || '';
    document.getElementById('sEmail').value = s.contact_email || '';
    document.getElementById('sPhone').value = s.contact_phone || '';
    document.getElementById('sInsta').value = (s.social_links || {}).instagram || '';
    document.getElementById('sFb').value = (s.social_links || {}).facebook || '';
    document.getElementById('sDeliveryPKR').value = s.delivery_pkr ?? 250;
    document.getElementById('sDeliveryUSD').value = s.delivery_usd ?? 5;
    document.getElementById('sDeliverySAR').value = s.delivery_sar ?? 20;
    const bd = s.bank_details || {};
    document.getElementById('sBankName').value = bd.bank_name || '';
    document.getElementById('sAccountTitle').value = bd.account_title || '';
    document.getElementById('sAccountNumber').value = bd.account_number || '';
    document.getElementById('sIBAN').value = bd.iban || '';
    document.getElementById('sBankInstructions').value = bd.instructions || '';
    document.getElementById('sMetaId').value = s.meta_pixel_id || '';
    document.getElementById('sMetaEnabled').checked = !!s.meta_pixel_enabled;
    document.getElementById('sTikTokId').value = s.tiktok_pixel_id || '';
    document.getElementById('sTikTokEnabled').checked = !!s.tiktok_pixel_enabled;
  } catch (e) { toast(e.message, 'error'); }
}

async function saveSettings(e) {
  e.preventDefault();
  const btn = document.getElementById('saveSettingsBtn');
  btn.disabled = true;
  btn.textContent = 'Saving...';

  const body = {
    store_name: document.getElementById('sStoreName').value.trim(),
    whatsapp: document.getElementById('sWhatsapp').value.trim(),
    contact_email: document.getElementById('sEmail').value.trim(),
    contact_phone: document.getElementById('sPhone').value.trim(),
    social_links: {
      instagram: document.getElementById('sInsta').value.trim(),
      facebook: document.getElementById('sFb').value.trim()
    },
    delivery_pkr: Number(document.getElementById('sDeliveryPKR').value) || 0,
    delivery_usd: Number(document.getElementById('sDeliveryUSD').value) || 0,
    delivery_sar: Number(document.getElementById('sDeliverySAR').value) || 0,
    bank_details: {
      bank_name: document.getElementById('sBankName').value.trim(),
      account_title: document.getElementById('sAccountTitle').value.trim(),
      account_number: document.getElementById('sAccountNumber').value.trim(),
      iban: document.getElementById('sIBAN').value.trim(),
      instructions: document.getElementById('sBankInstructions').value.trim()
    },
    meta_pixel_id: document.getElementById('sMetaId').value.trim() || null,
    meta_pixel_enabled: document.getElementById('sMetaEnabled').checked,
    tiktok_pixel_id: document.getElementById('sTikTokId').value.trim() || null,
    tiktok_pixel_enabled: document.getElementById('sTikTokEnabled').checked
  };

  try {
    await adminFetch('/api/settings', { method: 'PUT', body: JSON.stringify(body) });
    toast('Settings saved');
  } catch (ex) { toast(ex.message, 'error'); }
  finally { btn.disabled = false; btn.textContent = 'Save Settings'; }
}