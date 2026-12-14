// Содержимое одного раздела справочника. Формулы размечены нативным MathML.
export const theory = `<section class="help-theory">
<nav aria-label="Содержание теории" id="theory-top" tabindex="-1"><ol><li><button type="button" data-jump="theory-1">Маятник и система отсчёта</button></li>
<li><button type="button" data-jump="theory-2">Момент инерции</button></li>
<li><button type="button" data-jump="theory-3">Силы и моменты сил</button></li>
<li><button type="button" data-jump="theory-4">Связь движений и ускорение</button></li>
<li><button type="button" data-jump="theory-5">Время спуска и определение момента инерции</button></li>
<li><button type="button" data-jump="theory-6">Механическая энергия</button></li>
<li><button type="button" data-jump="theory-7">Намотка нитей и развороты</button></li>
<li><button type="button" data-jump="theory-8">Потери за цикл</button></li>
<li><button type="button" data-jump="theory-9">Отражённый свет и скорость маятника</button></li></ol></nav>
<h3 id="theory-1" tabindex="-1">1. Маятник и система отсчёта</h3>
<p>Почему колесо, подвешенное на нитях, опускается медленнее, чем при свободном падении? При спуске сила тяжести разгоняет центр масс, а натяжение нитей раскручивает колесо. Чем труднее раскрутить колесо, тем медленнее опускается его ось. На этой связи основан способ измерения момента инерции по времени спуска.</p>
<p>Колесо и ось рассматриваем как одно твёрдое тело массы <math><mi>m</mi></math>. Расстояния между любыми двумя его точками неизменны. Движение удобно разложить на поступательное движение вместе с центром масс <math><mi>C</mi></math> и вращение вокруг проходящей через него горизонтальной оси. При поступательном движении все точки получают одно и то же перемещение. В системе отсчёта, которая движется вместе с центром масс без вращения, точки вне оси описывают окружности вокруг неё.</p>
<p>Начало координат выберем в положении центра оси перед пуском. Координату <math><mi>x</mi></math> отсчитываем вертикально вниз. Тогда <math><mi>v</mi><mo>=</mo><mfrac><mrow><mtext>d</mtext><mi>x</mi></mrow><mrow><mtext>d</mtext><mi>t</mi></mrow></mfrac></math> — проекция скорости центра масс, <math><mi>a</mi><mo>=</mo><mfrac><mrow><mtext>d</mtext><mi>v</mi></mrow><mrow><mtext>d</mtext><mi>t</mi></mrow></mfrac></math> — проекция его ускорения, <math><mi>t</mi></math> — время после освобождения. При спуске <math><mi>v</mi><mo>&gt;</mo><mn>0</mn></math>, при подъёме <math><mi>v</mi><mo>&lt;</mo><mn>0</mn></math>. Нижней точке соответствует <math><mi>x</mi><mo>=</mo><mi>L</mi></math>, где <math><mi>L</mi><mo>=</mo><mn>0,650</mn></math> м — полный ход центра оси.</p>
<p><strong>Расчётная модель.</strong> Центр масс лежит на оси вращения и движется по вертикали. Нити считаем одинаковыми и невесомыми, силы натяжения — вертикальными. Пока на оси остаются витки, нити разматываются или наматываются без проскальзывания при постоянном радиусе <math><mi>r</mi></math>. Вблизи нижней точки связь между движением оси и вращением колеса меняется. Сопротивление действует на протяжении всего движения. Сначала рассмотрим участок первого спуска от фиксатора до датчика.</p>
<button type="button" data-jump="theory-top">К содержанию теории ↑</button><h3 id="theory-2" tabindex="-1">2. Момент инерции</h3>
<p>Момент инерции <math><mi>I</mi></math> характеризует инертность тела при вращении относительно выбранной оси. Вклад частицы с номером <math><mi>i</mi></math> равен произведению её массы <math><msub><mrow><mi>m</mi></mrow><mrow><mi>i</mi></mrow></msub></math> на квадрат расстояния <math><msub><mrow><mi>ρ</mi></mrow><mrow><mi>i</mi></mrow></msub></math> до оси. Суммируя вклады частиц или переходя к непрерывному распределению массы, получаем</p>
<div class="help-equation"><math display="block"><mi>I</mi><mo>=</mo><msub><mo>∑</mo><mi>i</mi></msub><msub><mrow><mi>m</mi></mrow><mrow><mi>i</mi></mrow></msub><msup><mrow><msub><mrow><mi>ρ</mi></mrow><mrow><mi>i</mi></mrow></msub></mrow><mrow><mn>2</mn></mrow></msup><mo>=</mo><mo>∫</mo><msup><mrow><mi>ρ</mi></mrow><mrow><mn>2</mn></mrow></msup><mtext>d</mtext><mi>m</mi></math></div>
<p>Здесь <math><mtext>d</mtext><mi>m</mi></math> — элемент массы, <math><mi>ρ</mi></math> — его кратчайшее расстояние до оси. Единица момента инерции — кг·м². Если переместить одну и ту же массу вдвое дальше от оси, её вклад увеличится в четыре раза.</p>
<p>Для однородного диска массы <math><mi>M</mi></math> и радиуса <math><mi>R</mi></math> момент инерции относительно оси симметрии равен <math><mfrac><mrow><mi>M</mi><msup><mrow><mi>R</mi></mrow><mrow><mn>2</mn></mrow></msup></mrow><mrow><mn>2</mn></mrow></mfrac></math>, для тонкого обруча тех же массы и радиуса — <math><mi>M</mi><msup><mrow><mi>R</mi></mrow><mrow><mn>2</mn></mrow></msup></math>. В установке учитывается вся сборка, включая ось. Её момент инерции вычисляют по размерам и плотности материала каждой детали и суммируют вклады относительно общей оси. В диске учитывают отверстие под стальную ось. При одинаковых массе и радиусе оси он наименьший у сплошного диска, больше у колеса со спицами и наибольший у колеса с массивным ободом.</p>
<button type="button" data-jump="theory-top">К содержанию теории ↑</button><h3 id="theory-3" tabindex="-1">3. Силы и моменты сил</h3>
<p>После освобождения на маятник действуют сила тяжести <math><mi>m</mi><mi>g</mi></math> и силы натяжения двух нитей. Здесь <math><mi>g</mi></math> — ускорение свободного падения (в установке 9,81 м/с²), <math><mi>T</mi></math> — модуль натяжения каждой нити. При симметричном подвесе ось остаётся горизонтальной. По второму закону Ньютона проекция равнодействующей на направленную вниз ось равна произведению массы на ускорение.</p>
<div class="help-equation"><math display="block"><mi>m</mi><mi>g</mi><mo>−</mo><mn>2</mn><mi>T</mi><mo>=</mo><mi>m</mi><mi>a</mi></math></div>
<div class="theory-scroll">
<figure>
<svg viewBox="0 0 640 282" role="img" aria-label="Силы при спуске и плечо натяжения относительно оси">
<defs>
<marker id="tf-a" markerWidth="8" markerHeight="7" refX="7" refY="3.5" orient="auto"><path fill="#185f53" d="M0 0L8 3.5 0 7 2 3.5Z"/></marker>
<pattern id="tf-h" width="6" height="6" patternUnits="userSpaceOnUse"><path d="M0 6L6 0" stroke="#adbbb7" stroke-width=".8"/></pattern>
</defs>
<text x="155" y="23">Вид со стороны обода</text><text x="474" y="23">Вид с торца оси</text>
<path class="guide" d="M312 38V268M155 49V266M36 145H278M365 145H584M474 46V244"/>
<g class="part">
<rect x="49" y="136" width="212" height="18" rx="2"/>
<path d="M135 105V69H175V105L181 115V175L175 185V221H135V185L129 175V115Z" fill="url(#tf-h)"/>
<rect x="124" y="119" width="62" height="52" rx="3"/><path d="M49 145H261" class="guide"/>
<circle cx="474" cy="145" r="44" fill="url(#tf-h)"/></g>
<path class="ink" d="M73 135V46M237 135V46M430 145V44M430 145H474M430 134H441V145"/>
<path class="vector" marker-end="url(#tf-a)" d="M73 135V62"/><path class="vector" marker-end="url(#tf-a)" d="M237 135V62"/>
<path class="vector" marker-end="url(#tf-a)" d="M155 145V256"/><path class="vector" marker-end="url(#tf-a)" d="M430 145V57"/>
<path class="vector" marker-end="url(#tf-a)" d="M474 145V245"/><path class="vector" marker-end="url(#tf-a)" d="M491 78A69 69 0 0 1 540 165"/>
<g class="symbol"><text x="56" y="75">T</text><text x="254" y="75">T</text><text x="178" y="251">mg</text>
<text x="170" y="140">C</text><text x="403" y="65">2T</text><text x="452" y="166">r</text>
<text x="490" y="138">C</text><text x="500" y="242">mg</text><text x="569" y="122">2Tr</text></g>
<circle cx="155" cy="145" r="3"/><circle cx="474" cy="145" r="3"/><circle cx="430" cy="145" r="3"/>
</svg>
<figcaption>Силы при первом спуске. Справа обе нити совмещены в проекции. Дуга показывает направление суммарного момента натяжений. Тормозящий момент сопротивления направлен противоположно дуге и на схеме не показан.</figcaption>
</figure>
</div>
<p>Момент силы относительно оси равен проекции вектора момента силы на эту ось. В данном случае силы перпендикулярны оси, поэтому модуль момента равен произведению силы на её плечо. Для сил на рисунке плечо — расстояние от центра оси до линии действия силы в торцевой проекции. Линия действия силы тяжести проходит через центр масс, поэтому сила тяжести не создаёт момента относительно оси вращения. Каждая нить направлена по касательной к оси и создаёт момент <math><mi>T</mi><mi>r</mi></math>. Оба момента стремятся повернуть колесо в одну сторону.</p>
<p>Положительным будем считать вращение по часовой стрелке при взгляде с торца, как на рисунке. Оно соответствует первому спуску. Обозначим угол поворота через <math><mi>φ</mi></math>, угловую скорость через <math><mi>ω</mi><mo>=</mo><mfrac><mrow><mtext>d</mtext><mi>φ</mi></mrow><mrow><mtext>d</mtext><mi>t</mi></mrow></mfrac></math>, угловое ускорение через <math><mi>α</mi><mo>=</mo><mfrac><mrow><mtext>d</mtext><mi>ω</mi></mrow><mrow><mtext>d</mtext><mi>t</mi></mrow></mfrac></math>. На первом спуске до начала разворота сопротивление представим тормозящим моментом <math><mo>−</mo><mi>r</mi><mo>(</mo><msub><mi>F</mi><mn>0</mn></msub><mo>+</mo><mi>b</mi><mi>v</mi><mo>)</mo></math>. Здесь <math><msub><mi>F</mi><mn>0</mn></msub></math> — постоянная составляющая приведённой силы сопротивления, <math><mi>b</mi></math> — коэффициент линейного сопротивления. Тогда</p>
<div class="help-equation"><math display="block"><mn>2</mn><mi>T</mi><mi>r</mi><mo>−</mo><mi>r</mi><mo>(</mo><msub><mi>F</mi><mn>0</mn></msub><mo>+</mo><mi>b</mi><mi>v</mi><mo>)</mo><mo>=</mo><mi>I</mi><mi>α</mi></math></div>
<button type="button" data-jump="theory-top">К содержанию теории ↑</button><h3 id="theory-4" tabindex="-1">4. Связь движений и ускорение</h3>
<p>Пока на оси остаются витки, при повороте оси на угол <math><mi>φ</mi></math>, измеренный в радианах от начального положения, каждая нить разматывается на длину <math><mi>r</mi><mi>φ</mi></math>. На первом спуске ровно на столько же опускается центр оси. Последовательно дифференцируя по времени, получаем</p>
<div class="help-equation"><math display="block"><mi>x</mi><mo>=</mo><mi>r</mi><mi>φ</mi><mo>,</mo> <mspace width="1em"/><mi>v</mi><mo>=</mo><mi>r</mi><mi>ω</mi><mo>,</mo> <mspace width="1em"/><mi>a</mi><mo>=</mo><mi>r</mi><mi>α</mi></math></div>
<p>В эти соотношения входит радиус оси <math><mi>r</mi><mo>=</mo><mn>4,00</mn></math> мм, а не внешний радиус колеса <math><mi>R</mi><mo>=</mo><mn>65</mn></math> мм. На других участках движения направление намотки может измениться. Связь модулей <math><mo>|</mo><mi>v</mi><mo>|</mo><mo>=</mo><mi>r</mi><mo>|</mo><mi>ω</mi><mo>|</mo></math> сохраняется вне области нижнего разворота.</p>
<p>Подставим <math><mi>α</mi><mo>=</mo><mfrac><mrow><mi>a</mi></mrow><mrow><mi>r</mi></mrow></mfrac></math> в уравнение вращения и разделим обе части на <math><mi>r</mi></math>.</p>
<div class="help-equation"><math display="block"><mn>2</mn><mi>T</mi><mo>=</mo><mfrac><mrow><mi>I</mi><mi>a</mi></mrow><mrow><msup><mi>r</mi><mn>2</mn></msup></mrow></mfrac><mo>+</mo><msub><mi>F</mi><mn>0</mn></msub><mo>+</mo><mi>b</mi><mi>v</mi></math></div>
<p>Исключим натяжение из уравнения поступательного движения <math><mi>m</mi><mi>a</mi><mo>=</mo><mi>m</mi><mi>g</mi><mo>−</mo><mn>2</mn><mi>T</mi></math>.</p>
<div class="help-equation"><math display="block"><mo>(</mo><mi>m</mi><mo>+</mo><mfrac><mrow><mi>I</mi></mrow><mrow><msup><mi>r</mi><mn>2</mn></msup></mrow></mfrac><mo>)</mo><mi>a</mi><mo>=</mo><mi>m</mi><mi>g</mi><mo>−</mo><msub><mi>F</mi><mn>0</mn></msub><mo>−</mo><mi>b</mi><mi>v</mi></math></div>
<p>Введём приведённую массу <math><mi>A</mi></math> и постоянную часть движущей силы <math><mi>F</mi></math>.</p>
<div class="help-equation"><math display="block"><mi>A</mi><mo>=</mo><mi>m</mi><mo>+</mo><mfrac><mrow><mi>I</mi></mrow><mrow><msup><mi>r</mi><mn>2</mn></msup></mrow></mfrac><mo>,</mo><mo> </mo><mi>F</mi><mo>=</mo><mi>m</mi><mi>g</mi><mo>−</mo><msub><mi>F</mi><mn>0</mn></msub></math></div>
<div class="help-equation"><math display="block"><mi>a</mi><mo>=</mo><mfrac><mrow><mi>F</mi><mo>−</mo><mi>b</mi><mi>v</mi></mrow><mrow><mi>A</mi></mrow></mfrac></math></div>
<p>Слагаемое <math><mfrac><mrow><mi>I</mi></mrow><mrow><msup><mi>r</mi><mn>2</mn></msup></mrow></mfrac></math> имеет размерность массы. Чем больше момент инерции сборки, тем меньше начальное ускорение <math><msub><mi>a</mi><mn>0</mn></msub><mo>=</mo><mfrac><mrow><mi>F</mi></mrow><mrow><mi>A</mi></mrow></mfrac></math>. По мере разгона сопротивление растёт и ускорение убывает. Поэтому при сравнении колёс важно сохранять одинаковыми высоту спуска и условия пуска.</p>
<button type="button" data-jump="theory-top">К содержанию теории ↑</button><h3 id="theory-5" tabindex="-1">5. Время спуска и определение момента инерции</h3>
<p>Для спуска из состояния покоя нужно найти скорость и координату в момент <math><mi>t</mi></math>. Введём постоянную времени <math><mi>τ</mi><mo>=</mo><mfrac><mrow><mi>A</mi></mrow><mrow><mi>b</mi></mrow></mfrac></math> и величину <math><mi>U</mi><mo>=</mo><mfrac><mrow><mi>F</mi></mrow><mrow><mi>b</mi></mrow></mfrac></math> с размерностью скорости. Если бы разматывание продолжалось достаточно долго, скорость приближалась бы к <math><mi>U</mi></math>. На установке ход оси ограничен.</p>
<div class="help-equation"><math display="block"><mfrac><mrow><mi>d</mi><mi>v</mi></mrow><mrow><mi>d</mi><mi>t</mi></mrow></mfrac><mo>=</mo><mfrac><mrow><mi>U</mi><mo>−</mo><mi>v</mi></mrow><mrow><mi>τ</mi></mrow></mfrac></math></div>
<p>Разделим переменные и проинтегрируем от момента освобождения оси, когда <math><mi>v</mi><mo>=</mo><mn>0</mn></math>.</p>
<div class="help-equation"><math display="block"><mi>ln</mi><mo>(</mo><mfrac><mi>U</mi><mrow><mi>U</mi><mo>−</mo><mi>v</mi></mrow></mfrac><mo>)</mo><mo>=</mo><mfrac><mi>t</mi><mi>τ</mi></mfrac></math></div>
<div class="help-equation"><math display="block"><mi>v</mi><mo>(</mo><mi>t</mi><mo>)</mo><mo>=</mo><mi>U</mi><mo>(</mo><mn>1</mn><mo>−</mo><mi>exp</mi><mo>(</mo><mo>−</mo><mfrac><mrow><mi>t</mi></mrow><mrow><mi>τ</mi></mrow></mfrac><mo>)</mo><mo>)</mo></math></div>
<p>Интегрируя скорость по времени и учитывая <math><mi>x</mi><mo>(</mo><mn>0</mn><mo>)</mo><mo>=</mo><mn>0</mn></math>, находим путь центра оси.</p>
<div class="help-equation"><math display="block"><mi>x</mi><mo>(</mo><mi>t</mi><mo>)</mo><mo>=</mo><mi>U</mi><mo>(</mo><mi>t</mi><mo>−</mo><mi>τ</mi><mo>(</mo><mn>1</mn><mo>−</mo><mi>exp</mi><mo>(</mo><mo>−</mo><mfrac><mrow><mi>t</mi></mrow><mrow><mi>τ</mi></mrow></mfrac><mo>)</mo><mo>)</mo><mo>)</mo></math></div>
<p>В момент прохождения центра оси через уровень луча <math><mi>x</mi><mo>(</mo><mi>t</mi><mo>)</mo><mo>=</mo><mi>h</mi></math>. Если заданы параметры колеса, по этому уравнению находят время спуска. В обратной задаче измеряют <math><mi>h</mi></math> и <math><mi>t</mi></math>, подбирают <math><mi>A</mi></math> до совпадения расчётного пути с измеренным и вычисляют</p>
<div class="help-equation"><math display="block"><mi>I</mi><mo>=</mo><msup><mi>r</mi><mn>2</mn></msup><mo>(</mo><mi>A</mi><mo>−</mo><mi>m</mi><mo>)</mo></math></div>
<p>При фиксированном времени путь уменьшается с ростом <math><mi>A</mi></math>. Это позволяет однозначно определить приведённую массу методом деления отрезка пополам. Порядок вычислений приведён в работе 01.</p>
<p><strong>Сравнение с равноускоренным движением.</strong> Если <math><mi>t</mi></math> мало по сравнению с <math><mi>τ</mi></math>, то в начале спуска <math><mi>x</mi><mo>≈</mo><mfrac><mrow><mi>F</mi><msup><mi>t</mi><mn>2</mn></msup></mrow><mrow><mn>2</mn><mi>A</mi></mrow></mfrac></math>. Для строго постоянного ускорения и пуска из покоя выполняется <math><mi>h</mi><mo>=</mo><mfrac><mrow><mi>a</mi><msup><mi>t</mi><mn>2</mn></msup></mrow><mrow><mn>2</mn></mrow></mfrac></math>. Поэтому по каждому измерению удобно вычислить эффективное ускорение</p>
<div class="help-equation"><math display="block"><msub><mi>a</mi><mtext>э</mtext></msub><mo>=</mo><mfrac><mrow><mn>2</mn><mi>h</mi></mrow><mrow><msup><mi>t</mi><mn>2</mn></msup></mrow></mfrac></math></div>
<p>Это ускорение, при котором равноускоренно движущееся из покоя тело прошло бы тот же путь за то же время. Оно отличается от мгновенного ускорения на уровне луча. Если пренебречь обеими составляющими сопротивления, получим упрощённую оценку</p>
<div class="help-equation"><math display="block"><msub><mi>I</mi><mtext>п</mtext></msub><mo>=</mo><mi>m</mi><msup><mi>r</mi><mn>2</mn></msup><mo>(</mo><mfrac><mrow><mi>g</mi><msup><mi>t</mi><mn>2</mn></msup></mrow><mrow><mn>2</mn><mi>h</mi></mrow></mfrac><mo>−</mo><mn>1</mn><mo>)</mo></math></div>
<p>В этой оценке уменьшение ускорения из-за сопротивления ошибочно относят к инерции вращения. Систематическое завышение <math><msub><mi>I</mi><mtext>п</mtext></msub></math> можно оценить по результатам работы 01.</p>
<button type="button" data-jump="theory-top">К содержанию теории ↑</button><h3 id="theory-6" tabindex="-1">6. Механическая энергия</h3>
<p>Выберем нулевой уровень потенциальной энергии в нижней точке. Тогда высота центра масс над этим уровнем равна <math><mi>L</mi><mo>−</mo><mi>x</mi></math>. Потенциальная энергия <math><msub><mrow><mi>E</mi></mrow><mrow><mtext>п</mtext></mrow></msub></math> определяется положением центра масс, а кинетическая энергия <math><msub><mrow><mi>E</mi></mrow><mrow><mtext>к</mtext></mrow></msub></math> складывается из энергий поступательного и вращательного движений.</p>
<div class="help-equation"><math display="block"><msub><mrow><mi>E</mi></mrow><mrow><mtext>п</mtext></mrow></msub><mo>=</mo><mi>m</mi><mi>g</mi><mo>(</mo><mi>L</mi><mo>−</mo><mi>x</mi><mo>)</mo></math>
<math display="block"><msub><mrow><mi>E</mi></mrow><mrow><mtext>к</mtext></mrow></msub><mo>=</mo><mfrac><mrow><mi>m</mi><msup><mrow><mi>v</mi></mrow><mrow><mn>2</mn></mrow></msup></mrow><mrow><mn>2</mn></mrow></mfrac><mo>+</mo><mfrac><mrow><mi>I</mi><msup><mrow><mi>ω</mi></mrow><mrow><mn>2</mn></mrow></msup></mrow><mrow><mn>2</mn></mrow></mfrac></math></div>
<p>Вне области нижнего разворота можно исключить угловую скорость с помощью связи <math><mo>|</mo><mi>v</mi><mo>|</mo><mo>=</mo><mi>r</mi><mo>|</mo><mi>ω</mi><mo>|</mo></math>. Тогда</p>
<div class="help-equation">
<math display="block"><msub><mrow><mi>E</mi></mrow><mrow><mtext>к</mtext></mrow></msub><mo>=</mo><mfrac><mrow><mn>1</mn></mrow><mrow><mn>2</mn></mrow></mfrac><mo>(</mo><mi>m</mi><mo>+</mo><mfrac><mrow><mi>I</mi></mrow><mrow><msup><mrow><mi>r</mi></mrow><mrow><mn>2</mn></mrow></msup></mrow></mfrac><mo>)</mo><msup><mrow><mi>v</mi></mrow><mrow><mn>2</mn></mrow></msup></math></div>
<p>При разматывании нитей без проскальзывания натяжение уменьшает разгон центра масс и одновременно раскручивает колесо. Суммарная мощность натяжений равна нулю. Полная механическая энергия <math><mi>E</mi></math> равна сумме потенциальной и кинетической энергий. Сопротивление уменьшает эту сумму. Обозначим через <math><mi>Q</mi></math> энергию, рассеянную с момента пуска. По закону сохранения энергии при старте из покоя</p>
<div class="help-equation"><math display="block"><mi>E</mi><mo>+</mo><mi>Q</mi><mo>=</mo><mi>m</mi><mi>g</mi><mi>L</mi></math></div>
<div class="help-equation"><math display="block"><mi>m</mi><mi>g</mi><mi>x</mi><mo>=</mo><mfrac><mrow><mi>m</mi><msup><mi>v</mi><mn>2</mn></msup></mrow><mrow><mn>2</mn></mrow></mfrac><mo>+</mo><mfrac><mrow><mi>I</mi><msup><mi>ω</mi><mn>2</mn></msup></mrow><mrow><mn>2</mn></mrow></mfrac><mo>+</mo><mi>Q</mi></math></div>
<p>На участке первого спуска до датчика мощность потерь равна <math><mo>(</mo><msub><mi>F</mi><mn>0</mn></msub><mo>+</mo><mi>b</mi><mi>v</mi><mo>)</mo><mi>v</mi></math>. Для расчётной проверки на высоте спуска <math><mi>h</mi></math> найдите момент <math><msub><mi>t</mi><mi>h</mi></msub></math> из условия <math><mi>x</mi><mo>(</mo><msub><mi>t</mi><mi>h</mi></msub><mo>)</mo><mo>=</mo><mi>h</mi></math>. Подставьте мгновенную скорость на этом уровне <math><mi>v</mi><mo>(</mo><mi>h</mi><mo>)</mo></math> в баланс энергии.</p>
<div class="help-equation"><math display="block"><mi>Q</mi><mo>(</mo><mi>h</mi><mo>)</mo><mo>=</mo><mi>m</mi><mi>g</mi><mi>h</mi><mo>−</mo><mfrac><mrow><mi>A</mi></mrow><mrow><mn>2</mn></mrow></mfrac><msup><mi>v</mi><mn>2</mn></msup><mo>(</mo><mi>h</mi><mo>)</mo></math></div>
<div class="theory-scroll">
<figure>
<svg viewBox="0 0 640 294" role="img" aria-label="Потенциальная, кинетическая и полная энергия в зависимости от координаты">
<defs>
<marker id="te-a" markerWidth="8" markerHeight="7" refX="7" refY="3.5" orient="auto"><path fill="#185f53" d="M0 0L8 3.5 0 7 2 3.5Z"/></marker>
<pattern id="te-h" width="6" height="6" patternUnits="userSpaceOnUse"><path d="M0 6L6 0" stroke="#adbbb7" stroke-width=".8"/></pattern>
</defs>
<path class="guide" d="M296 54V246M514 54V246M78 150H514"/>
<path class="vector" marker-end="url(#te-a)" d="M78 248V17"/><path class="vector" marker-end="url(#te-a)" d="M76 246H572"/>
<path class="ink" d="M78.00 54.00L78.29 54.00L79.15 54.01L80.59 54.02L82.61 54.03L85.19 54.05L88.35 54.09L92.07 54.13L96.36 54.18L101.22 54.25L106.64 54.33L112.62 54.43L119.16 54.55L126.26 54.68L133.92 54.84L142.13 55.01L150.90 55.21L160.22 55.43L170.08 55.67L180.50 55.95L191.47 56.25L202.98 56.57L215.03 56.93L227.63 57.32L240.77 57.74L254.45 58.20L268.67 58.68L283.42 59.21L298.71 59.77L314.53 60.37L330.88 61.01L347.77 61.69L365.18 62.41L383.12 63.17L401.59 63.98L420.58 64.83L440.09 65.73L460.12 66.67L480.68 67.66L501.75 68.70L514 69.70" style="stroke-width:2.2"/>
<path class="ink" d="M78 54L514 246" style="stroke:#975325;stroke-width:2.5;stroke-dasharray:9 4"/>
<path class="ink" d="M78.00 246.00L78.29 245.87L79.15 245.50L80.59 244.87L82.61 244.00L85.19 242.89L88.35 241.53L92.07 239.93L96.36 238.10L101.22 236.03L106.64 233.72L112.62 231.19L119.16 228.42L126.26 225.43L133.92 222.21L142.13 218.77L150.90 215.11L160.22 211.22L170.08 207.12L180.50 202.81L191.47 198.28L202.98 193.54L215.03 188.59L227.63 183.43L240.77 178.06L254.45 172.49L268.67 166.72L283.42 160.75L298.71 154.58L314.53 148.21L330.88 141.65L347.77 134.89L365.18 127.94L383.12 120.81L401.59 113.48L420.58 105.97L440.09 98.27L460.12 90.40L480.68 82.34L501.75 74.10L514 69.70" style="stroke:#185f53;stroke-width:2.5"/>
<g class="symbol"><text x="55" y="24">E</text><text x="589" y="251">x</text>
<text x="46" y="59">mgL</text><text x="39" y="155">mgL/2</text><text x="65" y="266">0</text>
<text x="296" y="269">L/2</text><text x="514" y="269">L</text></g>
<text x="297" y="42">Полная энергия</text>
<text x="223" y="82" fill="#87481d">Потенциальная</text>
<text x="438" y="139" fill="#185f53">Кинетическая</text>
</svg>
<figcaption>Первый спуск сплошного диска. Полная механическая энергия уменьшается. На половине пути кинетическая энергия меньше оставшейся потенциальной на величину потерь с момента пуска.</figcaption>
</figure>
</div>
<p>На уровне датчика уменьшение потенциальной энергии равно <math><mi>m</mi><mi>g</mi><mi>h</mi></math>. Именно эту величину сравнивают с кинетической энергией на том же уровне. На этом участке отношение энергии вращения к энергии поступательного движения при ненулевой скорости равно <math><mfrac><mrow><mi>I</mi></mrow><mrow><mi>m</mi><msup><mrow><mi>r</mi></mrow><mrow><mn>2</mn></mrow></msup></mrow></mfrac></math>. Чем дальше от оси сосредоточена масса, тем большая доля энергии приходится на вращение.</p>
<button type="button" data-jump="theory-top">К содержанию теории ↑</button><h3 id="theory-7" tabindex="-1">7. Намотка нитей и развороты</h3>
<p>При спуске свободные участки нитей удлиняются. Когда с оси сходит последний виток, меняются положение точек приложения сил натяжения и плечи этих сил. В реальной установке на ход разворота влияют также растяжение нитей и колебания оси. Рассмотрим, как этот переход описан в виртуальной лаборатории.</p>
<div class="theory-scroll">
<figure>
<svg viewBox="0 0 640 245" role="img" aria-label="Расположение нитей до и после разворотов">
<defs>
<marker id="tw-a" markerWidth="8" markerHeight="7" refX="7" refY="3.5" orient="auto"><path fill="#185f53" d="M0 0L8 3.5 0 7 2 3.5Z"/></marker>
<pattern id="tw-h" width="6" height="6" patternUnits="userSpaceOnUse"><path d="M0 6L6 0" stroke="#adbbb7" stroke-width=".8"/></pattern>
</defs>
<g transform="translate(108 0)">
<text y="23">Первый спуск</text>
<path class="guide" d="M0 50V217M-65 135H65"/>
<circle class="part" cy="135" r="32" fill="url(#tw-h)"/>
<g transform="scale(1 1)"><path class="ink" d="M-32 135V52M-56 52H-8"/><path d="M-56 52V42H-8V52Z" fill="url(#tw-h)"/>
<path class="ink" d="M-32 135A32 32 0 1 0 0 103" style="stroke-width:3"/><circle cx="-32" cy="135" r="3"/></g>
<circle cy="135" r="2.8"/><path class="vector" marker-end="url(#tw-a)" d="M0 135V203"/>
<path class="vector" marker-end="url(#tw-a)" transform="scale(1 1)" d="M-23 88A52 52 0 0 1 49 153"/>
<text class="symbol" x="14" y="201">v</text><text class="symbol" x="65" y="119">ω</text>
<text y="234">Разматывание</text></g>
<g transform="translate(320 0)">
<text y="23">Подъём</text>
<path class="guide" d="M0 50V217M-65 135H65"/>
<circle class="part" cy="135" r="32" fill="url(#tw-h)"/>
<g transform="scale(-1 1)"><path class="ink" d="M-32 135V52M-56 52H-8"/><path d="M-56 52V42H-8V52Z" fill="url(#tw-h)"/>
<path class="ink" d="M-32 135A32 32 0 1 0 0 103" style="stroke-width:3"/><circle cx="-32" cy="135" r="3"/></g>
<circle cy="135" r="2.8"/><path class="vector" marker-end="url(#tw-a)" d="M0 135V67"/>
<path class="vector" marker-end="url(#tw-a)" transform="scale(1 1)" d="M49 153A52 52 0 0 1 -49 153"/>
<text class="symbol" x="14" y="78">v</text><text class="symbol" x="17" y="207">ω</text>
<text y="234">Наматывание</text></g>
<g transform="translate(532 0)">
<text y="23">Следующий спуск</text>
<path class="guide" d="M0 50V217M-65 135H65"/>
<circle class="part" cy="135" r="32" fill="url(#tw-h)"/>
<g transform="scale(-1 1)"><path class="ink" d="M-32 135V52M-56 52H-8"/><path d="M-56 52V42H-8V52Z" fill="url(#tw-h)"/>
<path class="ink" d="M-32 135A32 32 0 1 0 0 103" style="stroke-width:3"/><circle cx="-32" cy="135" r="3"/></g>
<circle cy="135" r="2.8"/><path class="vector" marker-end="url(#tw-a)" d="M0 135V203"/>
<path class="vector" marker-end="url(#tw-a)" transform="scale(-1 1)" d="M-23 88A52 52 0 0 1 49 153"/>
<text class="symbol" x="14" y="201">v</text><text class="symbol" x="-65" y="119">ω</text>
<text y="234">Разматывание</text></g>
</svg>
<figcaption>Намотка в торцевой проекции. Прямая стрелка показывает скорость центра оси, дуга — направление вращения. Показаны состояния между разворотами. В 3D-сцене витки изображены условно.</figcaption>
</figure>
</div>
<p><strong>Нижний разворот.</strong> При первом спуске последний виток сходит с оси на высоте <math><mi>H</mi><mo>=</mo><mi>r</mi></math> над нижней точкой. Пока колесо продолжает вращаться, точка крепления каждой нити переходит с одной стороны оси на другую через верхнее положение. Сначала центр масс опускается ещё на один радиус, затем поднимается на ту же высоту. После этого нити наматываются с противоположной стороны и при первом подъёме выполняется <math><mi>v</mi><mo>=</mo><mo>−</mo><mi>r</mi><mi>ω</mi></math>.</p>
<p>В модели центр оси движется строго вертикально. Для описания нижнего разворота принята приближённая кинематическая связь, которая учитывает изменение плеча силы натяжения. Отсчитаем угол <math><mi>θ</mi></math> от положения, в котором точки крепления нитей находятся над центром оси. Направление отсчёта то же, что для <math><mi>φ</mi></math>, поэтому <math><mi>ω</mi><mo>=</mo><mfrac><mrow><mi>d</mi><mi>θ</mi></mrow><mrow><mi>d</mi><mi>t</mi></mrow></mfrac></math>. При первом развороте угол меняется от <math><mo>−</mo><mfrac><mrow><mi>π</mi></mrow><mrow><mn>2</mn></mrow></mfrac></math> до <math><mfrac><mrow><mi>π</mi></mrow><mrow><mn>2</mn></mrow></mfrac></math>. Высота точки крепления относительно центра равна <math><mi>r</mi><mi>cos</mi><mi>θ</mi></math>. Если за время перехода её высоту над столом считать постоянной, получим</p>
<div class="help-equation"><math display="block"><mi>H</mi><mo>=</mo><mi>L</mi><mo>−</mo><mi>x</mi><mo>=</mo><mi>r</mi><mo>(</mo><mn>1</mn><mo>−</mo><mi>cos</mi><mi>θ</mi><mo>)</mo></math></div>
<div class="help-equation"><math display="block"><mi>v</mi><mo>=</mo><mo>−</mo><mfrac><mrow><mi>d</mi><mi>H</mi></mrow><mrow><mi>d</mi><mi>t</mi></mrow></mfrac><mo>=</mo><mo>−</mo><mi>r</mi><mi>ω</mi><mi>sin</mi><mi>θ</mi></math></div>
<p>В нижней точке <math><mi>θ</mi><mo>=</mo><mn>0</mn></math>, поэтому вертикальная скорость равна нулю, хотя колесо продолжает вращаться. Изменение знака скорости происходит плавно. При полном переходе колесо поворачивается на половину оборота. Если энергии мало, подъём может закончиться ещё до появления первого полного витка.</p>
<p>Плечо вертикальной силы натяжения по модулю равно <math><mi>r</mi><mo>|</mo><mi>sin</mi><mi>θ</mi><mo>|</mo></math>. При первом спуске момент натяжений направлен по ходу вращения, в нижней точке он равен нулю, а на подъёме направлен против вращения. Дифференцируя выражение для скорости, в нижней точке получаем <math><mi>a</mi><mo>=</mo><mo>−</mo><mi>r</mi><msup><mi>ω</mi><mn>2</mn></msup></math>. Отсюда по второму закону Ньютона натяжение каждой нити в этот момент равно</p>
<div class="help-equation"><math display="block"><mi>T</mi><mo>=</mo><mfrac><mrow><mi>m</mi></mrow><mrow><mn>2</mn></mrow></mfrac><mo>(</mo><mi>g</mi><mo>+</mo><mi>r</mi><msup><mi>ω</mi><mn>2</mn></msup><mo>)</mo></math></div>
<p>Такое описание предполагает вертикальное направление сил натяжения. Оно не учитывает небольшой наклон нитей при неподвижных верхних креплениях, их упругую деформацию и боковые колебания оси. Показанное в сцене перемещение точек контакта иллюстрирует смену стороны намотки.</p>
<p><strong>Верхний разворот.</strong> При подъёме кинетическая энергия переходит в потенциальную. В верхней точке обе скорости обращаются в нуль. При новом спуске колесо вращается в обратную сторону. При каждом подъёме часть энергии рассеивается, поэтому следующая вершина ниже предыдущей.</p>
<button type="button" data-jump="theory-top">К содержанию теории ↑</button><h3 id="theory-8" tabindex="-1">8. Потери за цикл</h3>
<p>В реальном маятнике часть механической энергии переходит во внутреннюю энергию при деформации нитей и трении, часть передаётся окружающему воздуху. Потерю за цикл можно определить по высотам двух последовательных верхних точек над нижним уровнем. При отсутствии проскальзывания в этих точках одновременно обращаются в нуль скорости поступательного и вращательного движений.</p>
<div class="help-equation"><math display="block"><msub><mrow><mi>H</mi></mrow><mrow><mi>n</mi></mrow></msub><mo>=</mo><mi>L</mi><mo>−</mo><msub><mrow><mi>x</mi></mrow><mrow><mi>n</mi></mrow></msub></math>
<math display="block"><mo>Δ</mo><msub><mrow><mi>E</mi></mrow><mrow><mi>n</mi></mrow></msub><mo>=</mo><mi>m</mi><mi>g</mi><mo>(</mo><msub><mrow><mi>H</mi></mrow><mrow><mi>n</mi></mrow></msub><mo>−</mo><msub><mrow><mi>H</mi></mrow><mrow><mi>n</mi><mo>+</mo><mn>1</mn></mrow></msub><mo>)</mo></math></div>
<p>Здесь <math><mi>n</mi></math> — номер верхней точки, <math><msub><mrow><mi>x</mi></mrow><mrow><mi>n</mi></mrow></msub></math> — её координата по направленной вниз шкале, <math><msub><mrow><mi>H</mi></mrow><mrow><mi>n</mi></mrow></msub></math> — высота над нижней точкой. Чем больше отсчёт по шкале, тем меньше оставшаяся энергия. За начальную вершину принимают положение перед первым пуском.</p>
<p>В пятой работе откройте «Графики» и выберите «Координата». Поскольку <math><mi>x</mi></math> отсчитывается вниз, верхним точкам траектории соответствуют <strong>минимумы</strong> графика <math><mi>x</mi><mo>(</mo><mi>t</mi><mo>)</mo></math>. Запишите координаты нескольких последовательных минимумов в метрах. Программа сохраняет отдельный отсчёт в момент каждого разворота. Закрепите точку щелчком и сравните соседние отсчёты стрелками ← и →. Под графиком координата показана с точностью до 0,001 м. Увеличение масштаба помогает выбрать нужную точку, но не меняет разрядность показания.</p>
<p><strong>Сопротивление в виртуальной установке.</strong> Коэффициенты сопротивления заданы для учебной модели. По ним нельзя судить о потерях в конкретной реальной установке без её калибровки. Введём величину <math><mi>u</mi><mo>=</mo><mi>r</mi><mi>ω</mi></math>. Она имеет размерность скорости и сохраняет знак при прохождении нижней точки. Вне области разворота <math><mo>|</mo><mi>u</mi><mo>|</mo><mo>=</mo><mo>|</mo><mi>v</mi><mo>|</mo></math>. Обозначим через <math><mi>s</mi></math> отношение плеча натяжения к радиусу оси со знаком, выбранным так, чтобы <math><mi>v</mi><mo>=</mo><mo>−</mo><mi>s</mi><mi>u</mi></math>. До начала первого нижнего разворота <math><mi>s</mi><mo>=</mo><mo>−</mo><mn>1</mn></math>, в области разворота <math><mi>s</mi><mo>=</mo><mi>sin</mi><mi>θ</mi></math>, на следующем участке намотки <math><mi>s</mi><mo>=</mo><mn>1</mn></math>.</p>
<p>Действие сопротивления при вращении представлено тормозящим моментом <math><mo>−</mo><mi>r</mi><mi>D</mi></math>. Величина <math><mi>D</mi></math> имеет размерность силы. Для движущегося маятника</p>
<div class="help-equation"><math display="block"><mi>D</mi><mo>=</mo><msub><mi>F</mi><mn>0</mn></msub><mi>sgn</mi><mo>(</mo><mi>u</mi><mo>)</mo><mo>+</mo><mi>b</mi><mi>u</mi><mo>+</mo><mi>k</mi><mo>(</mo><mn>1</mn><mo>−</mo><msup><mi>s</mi><mn>2</mn></msup><mo>)</mo><mi>u</mi><mo>|</mo><mi>u</mi><mo>|</mo></math></div>
<p>Первое слагаемое описывает сопротивление постоянного модуля, второе возрастает пропорционально скорости вращения. Функция <math><mi>sgn</mi><mo>(</mo><mi>u</mi><mo>)</mo></math> равна <math><mn>1</mn></math> при положительном <math><mi>u</mi></math> и <math><mo>−</mo><mn>1</mn></math> при отрицательном. Третье слагаемое учитывает дополнительные потери при смене стороны намотки. Оно обращается в нуль вне области разворота.</p>
<p>Для всех колёс коэффициенты одинаковы. Их значения и единицы измерения приведены в разделе «Паспорт установки».</p>
<p>С учётом знака плеча уравнения поступательного и вращательного движений принимают вид</p>
<div class="help-equation"><math display="block"><mi>m</mi><mi>a</mi><mo>=</mo><mi>m</mi><mi>g</mi><mo>−</mo><mn>2</mn><mi>T</mi></math></div>
<div class="help-equation"><math display="block"><mi>I</mi><mi>α</mi><mo>=</mo><mo>−</mo><mn>2</mn><mi>T</mi><mi>r</mi><mi>s</mi><mo>−</mo><mi>r</mi><mi>D</mi></math></div>
<p>На первом спуске до начала разворота <math><mi>u</mi><mo>=</mo><mi>v</mi></math>. Исключая натяжение, получаем</p>
<div class="help-equation"><math display="block"><mo>(</mo><mi>m</mi><mo>+</mo><mfrac><mrow><mi>I</mi></mrow><mrow><msup><mi>r</mi><mn>2</mn></msup></mrow></mfrac><mo>)</mo><mi>a</mi><mo>=</mo><mi>m</mi><mi>g</mi><mo>−</mo><msub><mi>F</mi><mn>0</mn></msub><mo>−</mo><mi>b</mi><mi>v</mi></math></div>
<p>С ростом скорости ускорение уменьшается. Подстановка времени спуска в формулу, выведенную при пренебрежении сопротивлением, завышает момент инерции.</p>
<p>Чтобы найти скорость изменения полной механической энергии, умножим первое уравнение на <math><mi>v</mi></math>, второе — на <math><mi>ω</mi></math> и учтём изменение потенциальной энергии. Мощности натяжений в сумме дают <math><mo>−</mo><mn>2</mn><mi>T</mi><mo>(</mo><mi>v</mi><mo>+</mo><mi>s</mi><mi>u</mi><mo>)</mo><mo>=</mo><mn>0</mn></math>. Остаётся мощность сопротивления</p>
<div class="help-equation"><math display="block"><mfrac><mrow><mi>d</mi><mi>E</mi></mrow><mrow><mi>d</mi><mi>t</mi></mrow></mfrac><mo>=</mo><mo>−</mo><mi>D</mi><mi>u</mi><mo>≤</mo><mn>0</mn></math></div>
<p>Энергия убывает непрерывно. Потери за цикл зависят от скорости движения и высоты, с которой начался спуск. Поэтому отношение соседних высот нужно определять для каждого цикла отдельно.</p>
<p><strong>Условие остановки.</strong> Когда вращение прекратилось, сопротивление покоя может удержать маятник, если <math><mi>m</mi><mi>g</mi><mo>|</mo><mi>s</mi><mo>|</mo><mo>≤</mo><msub><mi>F</mi><mn>0</mn></msub></math>. В модели порог сопротивления покоя принят равным постоянной составляющей сопротивления при движении. Если порог превышен, начинается обратное вращение. Одного равенства <math><mi>v</mi><mo>=</mo><mn>0</mn></math> для остановки недостаточно. В нижней точке при <math><mi>ω</mi><mo>≠</mo><mn>0</mn></math> маятник продолжает движение. Конечное положение покоя не следует считать очередной вершиной подъёма.</p>





<button type="button" data-jump="theory-top">К содержанию теории ↑</button><h3 id="theory-9" tabindex="-1">9. Отражённый свет и скорость маятника</h3>
<p>На оси нанесена непрерывная белая кольцевая полоса. Полоса охватывает всю окружность, поэтому для регистрации сигнала не требуется определённый угол поворота оси. При спуске сигнал возникает, когда луч попадает на поверхность полосы, и исчезает, когда ось целиком оказывается ниже луча. Измеряется длительность отражения, а не время перекрытия луча.</p>
<p>В модели луч считается бесконечно тонким. Интенсивность отражённого света не рассчитывается. Границы интервала и момент прохождения центра оси через уровень луча программа вычисляет по закону движения, без привязки к моментам отрисовки кадров. Высоту спуска до луча можно задавать в пределах от 6 до 61 см. Отражение регистрируется при <math><mo>|</mo><mi>x</mi><mo>−</mo><mi>h</mi><mo>|</mo><mo>≤</mo><mi>r</mi></math>. На первом спуске обозначим время появления сигнала через <math><msub><mrow><mi>t</mi></mrow><mrow><mn>1</mn></mrow></msub></math>, время прохождения центра оси через уровень луча — через <math><msub><mrow><mi>t</mi></mrow><mrow><mi>h</mi></mrow></msub></math>, а время исчезновения сигнала — через <math><msub><mrow><mi>t</mi></mrow><mrow><mn>2</mn></mrow></msub></math>.</p>
<p>Даже при самом низком положении датчика отражение заканчивается при <math><mi>x</mi><mo>=</mo><mn>0,614</mn></math> м. Последний виток сходит с оси при <math><mi>x</mi><mo>=</mo><mi>L</mi><mo>−</mo><mi>r</mi><mo>=</mo><mn>0,646</mn></math> м. На всём участке регистрации отражения при первом спуске выполняется связь <math><mi>v</mi><mo>=</mo><mi>r</mi><mi>ω</mi></math>. Ускорение при этом изменяется.</p>
<div class="theory-scroll">
<figure>
<svg viewBox="0 0 640 310" role="img" aria-label="Три положения белой отражающей полосы относительно неподвижного луча">
<defs>
<marker id="tl-a" markerWidth="8" markerHeight="7" refX="7" refY="3.5" orient="auto"><path fill="#185f53" d="M0 0L8 3.5 0 7 2 3.5Z"/></marker>
<pattern id="tl-h" width="6" height="6" patternUnits="userSpaceOnUse"><path d="M0 6L6 0" stroke="#adbbb7" stroke-width=".8"/></pattern>
</defs>
<g transform="translate(0 0)">
<text x="107" y="24">Начало отражения</text>
<path class="guide" d="M144 40V213M14 123H198"/>
<g class="part"><rect x="14" y="103" width="38" height="40" rx="2"/><rect x="46" y="114" width="8" height="18"/>
<circle cx="144" cy="89" r="34" fill="white"/><circle cx="144" cy="89" r="29" fill="url(#tl-h)"/></g>
<path class="ink" d="M138 89h12M144 83v12"/>
<path d="M54 123H144" stroke="#aa3b29" stroke-width="2"/>
<path d="M84 119l8 4-8 4Z" fill="#aa3b29"/>
<circle cx="144" cy="123" r="3.1" fill="#aa3b29"/>
<path class="vector" marker-end="url(#tl-a)" d="M192 64V101"/>
<text x="192" y="56" class="symbol">v</text>
<text x="107" y="234" class="symbol">x = h − r</text>
<text x="107" y="259" class="symbol">t₁</text></g>
<g transform="translate(211 0)">
<text x="107" y="24">Центр на уровне луча</text>
<path class="guide" d="M144 40V213M14 123H198"/>
<g class="part"><rect x="14" y="103" width="38" height="40" rx="2"/><rect x="46" y="114" width="8" height="18"/>
<circle cx="144" cy="123" r="34" fill="white"/><circle cx="144" cy="123" r="29" fill="url(#tl-h)"/></g>
<path class="ink" d="M138 123h12M144 117v12"/>
<path d="M54 123H110" stroke="#aa3b29" stroke-width="2"/>
<path d="M84 119l8 4-8 4Z" fill="#aa3b29"/>
<circle cx="110" cy="123" r="3.1" fill="#aa3b29"/>
<path class="vector" marker-end="url(#tl-a)" d="M192 64V101"/>
<text x="192" y="56" class="symbol">v</text>
<text x="107" y="234" class="symbol">x = h</text>
<text x="107" y="259" class="symbol">t<tspan baseline-shift="sub" font-size="13">h</tspan></text></g>
<g transform="translate(422 0)">
<text x="107" y="24">Конец отражения</text>
<path class="guide" d="M144 40V213M14 123H198"/>
<g class="part"><rect x="14" y="103" width="38" height="40" rx="2"/><rect x="46" y="114" width="8" height="18"/>
<circle cx="144" cy="157" r="34" fill="white"/><circle cx="144" cy="157" r="29" fill="url(#tl-h)"/></g>
<path class="ink" d="M138 157h12M144 151v12"/>
<path d="M54 123H144" stroke="#aa3b29" stroke-width="2"/>
<path d="M84 119l8 4-8 4Z" fill="#aa3b29"/>
<circle cx="144" cy="123" r="3.1" fill="#aa3b29"/>
<path class="vector" marker-end="url(#tl-a)" d="M192 64V101"/>
<text x="192" y="56" class="symbol">v</text>
<text x="107" y="234" class="symbol">x = h + r</text>
<text x="107" y="259" class="symbol">t₂</text></g><path class="ink" d="M107 268V278H529V268"/><text x="318" y="300" class="symbol">Δt = t₂ − t₁</text>
</svg>
<figcaption>Регистрация отражения при первом спуске. Показано поперечное сечение оси в месте белой полосы. Красным отмечены падающий луч и точка его встречи с поверхностью. Положения показаны схематично, без масштаба времени.</figcaption>
</figure>
</div>
<p>Оба режима требуют подготовленного прибора и стартового сигнала. В режиме «Время спуска» результат равен <math><msub><mrow><mi>t</mi></mrow><mrow><mi>h</mi></mrow></msub></math>. В режиме «Интервал» прибор измеряет длительность отражения. Повторные прохождения при подъёме или следующем спуске в измерение не входят.</p>
<p>В начале отражения центр оси находится на один радиус выше луча, в конце — на один радиус ниже. Обозначим соответствующие координаты через <math><msub><mrow><mi>x</mi></mrow><mrow><mn>1</mn></mrow></msub><mo>=</mo><mi>h</mi><mo>−</mo><mi>r</mi></math> и <math><msub><mrow><mi>x</mi></mrow><mrow><mn>2</mn></mrow></msub><mo>=</mo><mi>h</mi><mo>+</mo><mi>r</mi></math>. Тогда</p>
<div class="help-equation"><math display="block"><mo>Δ</mo><mi>t</mi><mo>=</mo><msub><mrow><mi>t</mi></mrow><mrow><mn>2</mn></mrow></msub><mo>−</mo><msub><mrow><mi>t</mi></mrow><mrow><mn>1</mn></mrow></msub></math>
<math display="block"><mo>Δ</mo><mi>x</mi><mo>=</mo><msub><mrow><mi>x</mi></mrow><mrow><mn>2</mn></mrow></msub><mo>−</mo><msub><mrow><mi>x</mi></mrow><mrow><mn>1</mn></mrow></msub><mo>=</mo><mn>2</mn><mi>r</mi></math></div>
<p>В принятой модели путь центра оси за этот интервал равен диаметру оси <math><mi>d</mi><mo>=</mo><mn>8,00</mn></math> мм. Ширина белой полосы вдоль оси в расчёт не входит. Среднюю скорость маятника определяют косвенно.</p>
<div class="help-equation"><math display="block"><mover><mrow><mi>v</mi></mrow><mo>¯</mo></mover><mo>=</mo><mfrac><mrow><mo>Δ</mo><mi>x</mi></mrow><mrow><mo>Δ</mo><mi>t</mi></mrow></mfrac><mo>=</mo><mfrac><mrow><mn>2</mn><mi>r</mi></mrow><mrow><mo>Δ</mo><mi>t</mi></mrow></mfrac></math></div>
<p>За время отражения маятник продолжает разгоняться. Средняя скорость относится ко всему участку длиной <math><mn>2</mn><mi>r</mi></math>. В работе 02 её используют как приближённую оценку скорости на уровне луча.</p>
<p>Чтобы проверить это приближение, по паспортному моменту инерции рассчитайте <math><mi>A</mi></math> и <math><mi>τ</mi></math>. Найдите из закона спуска три момента времени для координат <math><mi>h</mi><mo>−</mo><mi>r</mi></math>, <math><mi>h</mi></math> и <math><mi>h</mi><mo>+</mo><mi>r</mi></math>. Разность крайних моментов даёт расчётный интервал отражения. Сравните скорость, найденную по этому интервалу, с мгновенной скоростью <math><mi>v</mi><mo>(</mo><mi>h</mi><mo>)</mo></math> в момент прохождения центра через уровень луча. Для такой проверки берите время до округления показаний МЛ‑01.</p>
<p>Вклад округления оцените отдельно. Чем меньше интервал, тем сильнее одна и та же абсолютная ошибка времени влияет на вычисленную скорость. В кинетическую энергию скорость входит в квадрате, что усиливает влияние ошибки.</p>
<button type="button" data-jump="theory-top">К содержанию теории ↑</button>
</section>`;
