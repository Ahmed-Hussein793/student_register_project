const form = document.querySelector('form');
const loader = document.querySelector('.loader');
const mainContent = document.querySelector('main');
const body = document.querySelector('body');
const responseDiv = document.querySelector('.response');
const submitBtn = form.querySelector('button[type="submit"]');

function showLoader() {
  loader.style.display = 'flex';
  mainContent.style.opacity = '0.3';
  body.style.overflow = 'hidden';
  submitBtn.disabled = true;
}

function hideLoader() {
  loader.style.display = 'none';
  mainContent.style.opacity = '1';
  body.style.overflow = '';
  submitBtn.disabled = false;
}

function showResponse(data) {
  responseDiv.style.display = 'flex';
  const p = responseDiv.querySelector('p');
  p.innerHTML = data;
}

function hideResponse() {
  responseDiv.style.display = 'none';
}



form.addEventListener('submit', async (e) => {
  e.preventDefault();

  showLoader();

  const formData = new FormData(form);

  try {
    const response = await fetch('http://localhost:3000/register', {
      method: 'POST',
      body: formData,
    });

    const text = await response.text();

    hideLoader();

    if (!response.ok) {
      showResponse("❌ " + text);
      responseDiv.style.backgroundColor = '#198754'
      setTimeout(() => {
        hideResponse()
    }, 3000)
    } else {
      showResponse("✅ " + text);
      setTimeout(() => {
        hideResponse()
    }, 3000)
    }
  } catch (error) {
    showResponse('❌' + 'استقبال الطلبات غير متاح حاليا, الرجاء ارسال الطلب في الاوقات الرسمية')
    responseDiv.style.backgroundColor = '#B56A54'
    hideLoader();
    setTimeout(() => {
        hideResponse()
    }, 3000)
    }
});
