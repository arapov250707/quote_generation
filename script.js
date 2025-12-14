// === АДРЕС ВНЕШНЕГО API (Quotable - лучший бесплатный выбор) ===
const API_URL = "https://api.quotable.io/quotes/random"; 

// Элементы DOM
const quoteText = document.getElementById('mainQuote');
const quoteAuthor = document.getElementById('mainAuthor');
const favoritesList = document.getElementById('favoritesList');
const favCount = document.getElementById('favCount');
const favIcon = document.getElementById('favIcon');

// Глобальные переменные
let currentQuote = { text: "Нажмите 'Новая цитата', чтобы начать.", author: "QuoteGen" };
let favorites = [];


// === ГЛАВНАЯ ФУНКЦИЯ: ЗАГРУЗКА ЦИТАТЫ ЧЕРЕЗ API ===
async function generateNewQuote() {
    // Начало анимации
    quoteText.style.opacity = 0;
    quoteAuthor.style.opacity = 0;
    favIcon.className = 'fa-regular fa-heart'; // Сбрасываем иконку избранного
    
    setTimeout(async () => {
        quoteText.innerText = "Загрузка...";
        quoteAuthor.innerText = "— Ожидание API";
        
        try {
            // 1. ЗАПРОС К ВНЕШНЕМУ API
            const response = await fetch(API_URL);
            
            if (!response.ok) {
                // Если API вернул ошибку, переходим в блок catch
                throw new Error(`API вернул ошибку: ${response.status}`);
            }

            const data = await response.json();
            
            // Quotable возвращает массив, берем первый элемент
            const quoteData = data[0]; 
            
            // 2. ОБНОВЛЕНИЕ ТЕКСТА
            currentQuote = { 
                text: quoteData.content, 
                author: quoteData.author 
            };
            
            // Если цитата длинная, уменьшаем шрифт
            quoteText.style.fontSize = currentQuote.text.length > 150 ? '1.4rem' : '1.8rem'; 
            quoteText.innerText = `"${currentQuote.text}"`;
            quoteAuthor.innerText = `— ${currentQuote.author}`;
            
        } catch (error) {
            // 3. ОБРАБОТКА ОШИБКИ (НЕТ ИНТЕРНЕТА ИЛИ СЕРВЕР НЕ РАБОТАЕТ)
            console.error("Ошибка при получении цитаты с API:", error);
            currentQuote = { 
                text: "API недоступен. Проверьте подключение к интернету!", 
                author: "Ошибка сети" 
            };
            quoteText.innerText = `"${currentQuote.text}"`;
            quoteAuthor.innerText = `— ${currentQuote.author}`;
            quoteText.style.fontSize = '1.8rem';
        }
        
        // 4. АНИМАЦИЯ ПОЯВЛЕНИЯ
        quoteText.style.opacity = 1;
        quoteAuthor.style.opacity = 1;
        
    }, 300); 
}

// Запускаем при загрузке страницы
window.onload = generateNewQuote;


// === ФУНКЦИЯ: КОПИРОВАНИЕ ЦИТАТЫ (РАБОТАЕТ) ===
function copyQuote() {
    if (currentQuote.author.includes("Ошибка")) {
         alert("Сначала сгенерируйте рабочую цитату!");
         return;
    }
    const textToCopy = `"${currentQuote.text}" — ${currentQuote.author}`;
    navigator.clipboard.writeText(textToCopy).then(() => {
        alert("Цитата скопирована!");
    });
}


// === ФУНКЦИЯ: ДОБАВЛЕНИЕ В ИЗБРАННОЕ (РАБОТАЕТ) ===
function addToFavorites() {
    if (currentQuote.author.includes("Ошибка")) {
         alert("Нельзя добавить в избранное, так как API не работает.");
         return;
    }
    
    const isDuplicate = favorites.some(q => q.text === currentQuote.text);
    if (isDuplicate) {
        alert("Эта цитата уже в избранном!");
        return;
    }
    
    favorites.push(currentQuote);
    updateFavoritesUI();
    
    favIcon.className = 'fa-solid fa-heart';
    alert("Добавлено в избранное!");
}


// === ФУНКЦИЯ: ОБНОВЛЕНИЕ СПИСКА И СЧЕТЧИКА ===
function updateFavoritesUI() {
    favoritesList.innerHTML = '';
    favCount.innerText = favorites.length;

    // Начальный элемент (если список пуст)
    if (favorites.length === 0) {
        favoritesList.innerHTML = `
            <div class="fav-item initial-fav-item">
                <p>"Ваши избранные цитаты появятся здесь."</p>
                <div class="fav-footer"><span>— QuoteGen</span><i class="fa-solid fa-trash" style="color: transparent;"></i></div>
            </div>`;
        return;
    }
    
    // Перебираем избранные цитаты
    favorites.forEach((quote, index) => {
        const item = document.createElement('div');
        item.className = 'fav-item';
        item.innerHTML = `
            <p>"${quote.text.substring(0, 50)}..."</p>
            <div class="fav-footer">
                <span>— ${quote.author}</span>
                <i class="fa-solid fa-trash" onclick="removeFromFavorites(${index})"></i>
            </div>
        `;
        favoritesList.prepend(item);
    });
}

// === ФУНКЦИЯ: УДАЛЕНИЕ ИЗ ИЗБРАННОГО ===
function removeFromFavorites(index) {
    favorites.splice(index, 1); 
    updateFavoritesUI(); 
}

// Добавляем плавность переходам CSS
quoteText.style.transition = "opacity 0.3s ease";
quoteAuthor.style.transition = "opacity 0.3s ease";




// =================================================================
// ФУНКЦИЯ ПЕРЕВОДА (Использует MyMemory API)
// =================================================================
async function translateFree(text) {
    const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(text)}&langpair=en|ru`;
    
    try {
        const response = await fetch(url);
        const data = await response.json();

        if (data.responseStatus === 200) {
            return data.responseData.translatedText;
        } else {
            console.warn("Ошибка API перевода. Возвращаем оригинал.");
            return `[Ошибка перевода: ${text}]`;
        }
    } catch (error) {
        console.error("Ошибка сети при переводе:", error);
        return `[Не удалось перевести: ${text}]`;
    }
}

// =================================================================
// ОСНОВНАЯ ФУНКЦИЯ (Получение и перевод)
// =================================================================
async function generateNewQuote() {
    const quoteTextElement = document.getElementById('mainQuote');
    const quoteAuthorElement = document.getElementById('mainAuthor');

    // Очищаем предыдущие данные о цитате перед загрузкой
    quoteTextElement.dataset.quote = '';
    quoteTextElement.dataset.author = '';

    // Устанавливаем состояние загрузки
    quoteTextElement.innerText = "Загрузка и перевод...";
    quoteAuthorElement.innerText = "";

    try {
        const response = await fetch('https://dummyjson.com/quotes/random');
        
        if (!response.ok) throw new Error('Ошибка сети при получении цитаты');

        const data = await response.json();
        const originalQuote = data.quote;
        const author = data.author; 

        const translatedQuote = await translateFree(originalQuote);

        // 3. Обновляем элементы на странице
        quoteTextElement.innerText = `"${translatedQuote}"`;
        quoteAuthorElement.innerText = `— ${author}`; 

        // 4. Сохраняем текущую цитату в data-атрибуты для функции 'Избранное'
        quoteTextElement.dataset.quote = translatedQuote;
        quoteTextElement.dataset.author = author;

    } catch (error) {
        console.error(error);
        quoteTextElement.innerText = "Не удалось загрузить цитату. Попробуйте снова.";
        quoteAuthorElement.innerText = "";
    }
}

// =================================================================
// ФУНКЦИЯ КОПИРОВАНИЯ
// =================================================================
function copyQuote() {
    const quoteText = document.getElementById('mainQuote').innerText;
    const quoteAuthor = document.getElementById('mainAuthor').innerText;
    
    const fullQuote = `${quoteText} ${quoteAuthor}`;

    navigator.clipboard.writeText(fullQuote)
        .then(() => {
            alert("Цитата скопирована!");
        })
        .catch(err => {
            console.error('Ошибка при копировании: ', err);
            alert("Не удалось скопировать цитату.");
        });
}

