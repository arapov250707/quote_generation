/* =================================================================
   КОНФИГУРАЦИЯ И ЭЛЕМЕНТЫ DOM
   ================================================================= */
   const API_URL = "https://dummyjson.com/quotes";
   const TRANSLATE_URL = "https://api.mymemory.translated.net/get";
   
   // Основные элементы
   const quoteText = document.getElementById('mainQuote');
   const quoteAuthor = document.getElementById('mainAuthor');
   const btnNewQuote = document.getElementById('btnNewQuote');
   const btnCopy = document.getElementById('btnCopy');
   const btnFavHero = document.getElementById('btnFavHero');
   const favIconHero = document.getElementById('favIconHero');
   const btnHeaderFav = document.getElementById('btnHeaderFav');
   const btnShare = document.getElementById('btnShare');
   const btnSettings = document.getElementById('btnSettings');
   
   // Списки и кнопки
   const favoritesList = document.getElementById('favoritesList');
   const btnDeleteAll = document.getElementById('btnDeleteAll');
   const categoryButtons = document.querySelectorAll('.cat-btn');
   
   // Статистика
   const statViewed = document.getElementById('statViewed');
   const favCount = document.getElementById('favCount');
   const currentDate = document.getElementById('currentDate');
   
   // Состояние приложения
   let currentQuoteData = { text: "", author: "", originalText: "" };
   let viewedCount = 0;
   
   /* =================================================================
      ОСНОВНАЯ ЛОГИКА: ПОЛУЧЕНИЕ И ПЕРЕВОД
      ================================================================= */
   
   // Инициализация при загрузке
   document.addEventListener('DOMContentLoaded', () => {
       generateNewQuote();
       renderFavorites();
       updateDate();
   });
   
   // Слушатели событий
   btnNewQuote.addEventListener('click', () => generateNewQuote());
   btnCopy.addEventListener('click', copyQuote);
   btnFavHero.addEventListener('click', toggleFavorite);
   btnHeaderFav.addEventListener('click', toggleFavorite);
   btnDeleteAll.addEventListener('click', deleteAllFavorites);
   btnShare.addEventListener('click', shareQuote);
   btnSettings.addEventListener('click', toggleTheme);
   
   // Навешиваем события на категории
   categoryButtons.forEach(btn => {
       btn.addEventListener('click', (e) => {
           // Получаем тег из кнопки или ищем в closest (если нажали на иконку)
           const tag = e.target.closest('.cat-btn').dataset.tag;
           generateNewQuote(tag);
       });
   });
   
   /**
    * Получает цитату с API, при необходимости фильтрует по тегу,
    * затем переводит её.
    */
   async function generateNewQuote(tag = '') {
       // UI: Режим загрузки
       quoteText.style.opacity = 0.5;
       quoteText.innerText = "Загрузка...";
       quoteAuthor.innerText = "";
       resetFavIcon();
   
       let url = tag ? `${API_URL}/random?slug=${tag}` : `${API_URL}/random`;
       // *Примечание: DummyJSON иногда меняет структуру тегов, если тег не найден, он вернет рандомную*
       
       // Если используем специфичные теги, которых нет в DummyJSON, иногда лучше брать просто рандом
       // Но попробуем запросить.
   
       try {
           const response = await fetch(url);
           if (!response.ok) throw new Error('Ошибка API');
           
           const data = await response.json();
           // У DummyJSON иногда возвращается объект, иногда массив (если фильтр)
           // Но эндпоинт /random возвращает один объект
           const quoteObj = data; 
   
           // Перевод
           const translatedText = await translateText(quoteObj.quote);
           
           // Сохраняем в состояние
           currentQuoteData = {
               text: translatedText,
               author: quoteObj.author,
               originalText: quoteObj.quote
           };
   
           // UI: Отображение
           quoteText.innerText = `"${currentQuoteData.text}"`;
           quoteAuthor.innerText = `— ${currentQuoteData.author}`;
           quoteText.style.opacity = 1;
   
           // Обновляем статистику
           viewedCount++;
           statViewed.innerText = viewedCount;
   
           // Проверяем, есть ли уже в избранном (чтобы зажечь сердечко)
           checkIfFavorite();
   
       } catch (error) {
           console.error(error);
           quoteText.innerText = "Ошибка загрузки. Попробуйте снова.";
           quoteText.style.opacity = 1;
       }
   }
   
   /**
    * Переводит текст EN -> RU
    */
   async function translateText(text) {
       try {
           const url = `${TRANSLATE_URL}?q=${encodeURIComponent(text)}&langpair=en|ru`;
           const res = await fetch(url);
           const json = await res.json();
           
           if (json.responseStatus === 200) {
               return json.responseData.translatedText;
           }
           return text; // Возвращаем оригинал если перевод не удался
       } catch (e) {
           return text;
       }
   }
   
   /* =================================================================
      ФУНКЦИИ ДЕЙСТВИЙ (КОПИРОВАТЬ, ПОДЕЛИТЬСЯ, НАСТРОЙКИ)
      ================================================================= */
   
   function copyQuote() {
       if (!currentQuoteData.text) return;
       const fullText = `${currentQuoteData.text} — ${currentQuoteData.author}`;
       
       navigator.clipboard.writeText(fullText).then(() => {
           alert("Цитата скопирована в буфер обмена!");
       }).catch(err => {
           console.error('Ошибка копирования', err);
       });
   }
   
   function shareQuote() {
       if (!currentQuoteData.text) return;
       const fullText = `${currentQuoteData.text} — ${currentQuoteData.author}`;
   
       // Проверяем поддержку Web Share API (работает на мобильных/https)
       if (navigator.share) {
           navigator.share({
               title: 'QuoteGen',
               text: fullText,
           }).catch(console.error);
       } else {
           // Фолбэк для десктопа
           copyQuote();
           alert("Меню 'Поделиться' недоступно в этом браузере. Текст скопирован.");
       }
   }
   
   function toggleTheme() {
       document.body.classList.toggle('simple-mode');
       const isSimple = document.body.classList.contains('simple-mode');
       alert(isSimple ? "Включен спокойный режим" : "Включен режим градиента");
   }
   
   /* =================================================================
      ИЗБРАННОЕ (LOCAL STORAGE)
      ================================================================= */
   
   function getFavorites() {
       return JSON.parse(localStorage.getItem('favQuotes')) || [];
   }
   
   function saveFavorites(favs) {
       localStorage.setItem('favQuotes', JSON.stringify(favs));
       renderFavorites();
   }
   
   function toggleFavorite() {
       if (!currentQuoteData.text) return;
   
       const favs = getFavorites();
       const existingIndex = favs.findIndex(f => f.text === currentQuoteData.text);
   
       if (existingIndex >= 0) {
           // Удалить если уже есть
           alert("Цитата уже есть в избранном!");
       } else {
           // Добавить
           favs.push({
               text: currentQuoteData.text,
               author: currentQuoteData.author,
               id: Date.now()
           });
           saveFavorites(favs);
           
           // Анимация иконки
           favIconHero.className = "fa-solid fa-heart";
           favIconHero.style.color = "#e74c3c";
       }
   }
   
   function checkIfFavorite() {
       const favs = getFavorites();
       const exists = favs.some(f => f.text === currentQuoteData.text);
       if (exists) {
           favIconHero.className = "fa-solid fa-heart";
           favIconHero.style.color = "#e74c3c";
       } else {
           resetFavIcon();
       }
   }
   
   function resetFavIcon() {
       favIconHero.className = "fa-regular fa-heart";
       favIconHero.style.color = "";
   }
   
   function removeFromFav(id) {
       if(!confirm("Удалить эту цитату?")) return;
       let favs = getFavorites();
       favs = favs.filter(f => f.id !== id);
       saveFavorites(favs);
       checkIfFavorite(); // Если удалили текущую отображаемую цитату
   }
   
   function deleteAllFavorites() {
       if(confirm("Вы уверены, что хотите очистить всё избранное?")) {
           localStorage.removeItem('favQuotes');
           renderFavorites();
           resetFavIcon();
       }
   }
   
   function renderFavorites() {
       const favs = getFavorites();
       favoritesList.innerHTML = '';
       favCount.innerText = favs.length;
   
       if (favs.length === 0) {
           favoritesList.innerHTML = '<p style="font-style: italic; color: #888;">Список пуст...</p>';
           return;
       }
   
       // Показываем последние добавленные сверху
       favs.slice().reverse().forEach(item => {
           const div = document.createElement('div');
           div.className = 'fav-item';
           div.innerHTML = `
               <p>"${item.text}"</p>
               <div class="fav-footer">
                   <span>— ${item.author}</span>
                   <i class="fa-solid fa-trash" onclick="removeFromFav(${item.id})"></i>
               </div>
           `;
           favoritesList.appendChild(div);
       });
   }
   
   // Глобальная функция для удаления (чтобы работала из HTML onclick, хотя лучше через addEventListener)
   window.removeFromFav = removeFromFav;
   
   /* =================================================================
      ВСПОМОГАТЕЛЬНЫЕ
      ================================================================= */
   function updateDate() {
       const now = new Date();
       currentDate.innerText = now.toLocaleDateString('ru-RU');
   }