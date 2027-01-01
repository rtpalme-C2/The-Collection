const fs = require('node:fs');
const vm = require('node:vm');
const html = fs.readFileSync(require('node:path').join(__dirname, '..', 'the-collection.html'), 'utf8');
const script = html.match(/<script>([\s\S]*?)<\/script>/)[1];
const document = {addEventListener() {}};
const ctx = vm.createContext({document, console, URLSearchParams,
  window: {addEventListener() {}, location: {search: ''}}, confirm: () => true});
vm.runInContext(script, ctx);
vm.runInContext(`
function check(value, message) { if (!value) throw Error(message); }
function rejects(action, message) {
  let rejected = false;
  try { action(); } catch (error) { rejected = true; }
  check(rejected, message);
}
scheduleSave = render = () => {};
const terms = {status:'pending', incomingId:'b', date:'2026-11-01',
  cashAdded:0, cashReceived:0, fees:0, agreedValue:'', notes:'Even trade'};
items = [{id:'a', name:'Outgoing', status:'stash', cost:300, images:['original.jpg']},
         {id:'b', name:'Incoming', status:'wishlist'}];
applyTrade(prepareTrade('a', terms));
check(items[1].status === 'wishlist', 'pending preserves ownership');
rejects(() => validateTradeItemStatus('b','stash'), 'reserved wishlist protected');
rejects(() => validateTradeItemStatus('a','sold'), 'pending outgoing protected');
applyTrade(prepareTrade('a', {...terms, status:'completed'}));
check(items[0].status === 'traded' && items[1].status === 'stash', 'completed statuses');
check(items[1].cost === 300 && items[0].cost === 300, 'carried and original cost');
check(items[0].images[0] === 'original.jpg', 'outgoing image retained');
check(tradeSummary(items[1]).includes('from Outgoing'), 'incoming history');
check(JSON.parse(JSON.stringify(items))[0].trade.incomingId === 'b', 'JSON links round trip');
rejects(() => validateTradeItemStatus('a','stash'), 'completed outgoing protected');

items = [{id:'a',name:'Listed',status:'active',cost:200,costCurrency:'EUR',costUSD:220}];
const direct = {...terms,incomingId:'',incomingDraft:{name:'Direct',images:['https://example.com/direct.jpg']},
  cashAdded:50,cashReceived:20,fees:12,agreedValue:280};
applyTrade(prepareTrade('a',direct));
const originalId = items[0].trade.id;
check(items.length === 1 && items[0].status === 'active', 'direct pending stays in trade');
check(items[0].trade.incomingCostUSD === 262, 'cash and foreign basis');
cancelTrade('a');
check(items[0].status === 'active' && items[0].trade.status === 'cancelled', 'cancel preserves listing');
rejects(() => prepareTrade('a',{...direct,cashAdded:-1}), 'rejects negative amounts');
rejects(() => prepareTrade('a',{...direct,status:'completed',date:''}), 'completion needs a date');
applyTrade(prepareTrade('a',{...direct,status:'completed'}));
const [incoming,outgoing] = items;
check(outgoing.cancelledTrades[0].id === originalId && outgoing.trade.id !== originalId, 'cancelled history preserved');
check(incoming.name === 'Direct' && incoming.cost === 262 && incoming.acquisitionTradeId === outgoing.trade.id, 'direct completion');
check(incoming.images[0] === 'https://example.com/direct.jpg', 'direct photo retained');
check(carriedTradeCost({cost:null},outgoing.trade) === null, 'unknown basis stays unknown');
check(tradeTransactions().length === 2, 'history includes both transactions');

items.push({id:'listed',name:'Listing',status:'hold',price:500},
  {id:'sold',name:'Sold',status:'sold',cost:200,soldPrice:250,soldDate:'2027-01-01'},
  {id:'old',name:'Old sale',status:'sold',cost:null,soldPrice:100,soldDate:'2026-01-01'},
  {id:'ret',name:'Return',status:'returned',cost:900},
  {id:'wish',name:'Wish',status:'wishlist',price:150});
filterBrand = 'unrelated';
const summary = collectionSummary(items,[], '2027');
check(summary.owned === 2 && summary.cost.value === 262 && summary.cost.unknown === 1, 'owned and unknown cost');
check(summary.listed[1].value === 500 && summary.wishlist[1].value === 150, 'budget and asking');
check(summary.allSales[1].value === 350 && summary.allSales[2].unknown === 1, 'sales and unknown profit');
check(summary.yearSales[0] === 1 && summary.yearSales[2].value === 50, 'year sales and profit');
check(summary.completedTrades === 1 && summary.pendingTrades === 0, 'summary includes completed trades');
items[0].purchaseType = 'new';
items.push({id:'preowned', name:'Pre-Owned', status:'stash', purchaseType:'preowned'});
const summaryElement = {};
document.getElementById = () => summaryElement;
renderSummary();
check(summaryElement.innerHTML.includes('<dt>New</dt><dd>1</dd>'), 'new count has a label');
check(summaryElement.innerHTML.includes('<dt>Pre-Owned</dt><dd>1</dd>'), 'pre-owned count has a label');
check(summaryElement.innerHTML.includes('<dt>Not Recorded</dt><dd>1</dd>'), 'missing type has its own row');
check(summaryElement.innerHTML.includes('<span>Owned Pieces</span><strong>3</strong>'), 'missing type stays in owned count');
const palette = collectionSummary([
  {status:'stash', color:'Navy'}, {status:'active', color:'Deep Blue canvas / Bleu Indigo leather'},
  {status:'stash', color:'British Tan'}, {status:'stash', color:'Navy/Green'},
  {status:'stash', color:'Grey Multi'}, {status:'stash', color:''},
  {status:'stash', color:'Unfamiliar Name'}, {status:'sold', color:'Red'}
], [], '2027');
const counts = Object.fromEntries(palette.color.map(([family, records]) => [family, records.length]));
check(counts.Blue === 2 && counts['Brown & Tan'] === 1, 'groups named colors');
check(counts.Multicolor === 2 && counts['Not Recorded'] === 1 && counts.Other === 1, 'groups mixed, blank and unmapped colors');
check(Object.values(counts).reduce((total, count) => total + count, 0) === palette.owned, 'each owned piece counts once');
check(renderColorFamilies(palette.color).includes('<dt>Navy</dt><dd>1</dd>'), 'original color opens in family details');
items.push({id:'undated',name:'Undated',status:'sold',soldPrice:450,cost:200});
items.push({id:'high-cost',name:'High Cost',brand:'Expensive Brand',status:'stash',cost:1500});
renderSummary();
check(summaryElement.innerHTML.includes('<th scope="row">Undated Sales</th><td>1</td><td>$450</td><td>$250</td>'), 'undated sale is reported separately');
const chart = summaryElement.innerHTML.split('class="summary-cost-chart"')[1].split('</section>')[0];
check(chart.indexOf('Expensive Brand') < chart.indexOf('Unspecified'), 'purchase cost chart sorts by cost');
const originalImage = 'https://images.example.test/hero.jpg';
const cardFrame = {source:originalImage, scale:1.6, x:-24, y:-30, blend:true};
check(renderCardImages([originalImage], cardFrame).includes('framed blend-background'), 'matching photo uses framing');
check(renderCardImages([originalImage], cardFrame).includes('--frame-width:160%'), 'scale is applied through a card CSS property');
check(!renderCardImages(['https://images.example.test/replacement.jpg'], cardFrame).includes(' framed'), 'replacement image does not inherit old framing');
check(!renderCardImages([originalImage], {...cardFrame,x:'0; color:red'}).includes(' framed'), 'invalid values do not enter inline CSS');
const retail = collectionSummary([
  {status:'stash',cost:25,retailValue:48.75,retailCurrency:'USD'},
  {status:'hold',cost:40,retailValue:100,retailCurrency:'EUR'},
  {status:'stash',cost:50,retailValue:60},
  {status:'wishlist',retailValue:200,retailCurrency:'USD'}
], []);
check(retail.retailUSD.value === 48.75 && retail.retailUSD.unknown === 2, 'retail summary keeps exact USD retail separate from other currencies and unknowns');
check(retail.cost.value === 115, 'retail does not affect purchase cost');
console.log('Trade and Summary checks passed.');
`, ctx);
