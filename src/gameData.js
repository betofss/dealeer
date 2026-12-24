export const starterVehicles = [
  { id:'corolla-2018', brand:'Toyota', model:'Corolla XEi', year:2018, category:'Sedan', price:98500, image:'https://images.unsplash.com/photo-1621007947382-bb3c3994e3fb?auto=format&fit=crop&w=900&q=85', demand:1.08 },
  { id:'civic-2017', brand:'Honda', model:'Civic Touring', year:2017, category:'Sedan', price:112000, image:'https://images.unsplash.com/photo-1606152421802-db97b9c7a11b?auto=format&fit=crop&w=900&q=85', demand:1.12 },
  { id:'golf-2015', brand:'Volkswagen', model:'Golf GTI', year:2015, category:'Hatch', price:119000, image:'https://images.unsplash.com/photo-1617814076367-b759c7d7e738?auto=format&fit=crop&w=900&q=85', demand:1.18 },
  { id:'hrv-2020', brand:'Honda', model:'HR-V EXL', year:2020, category:'SUV', price:128000, image:'https://images.unsplash.com/photo-1519641471654-76ce0107ad1b?auto=format&fit=crop&w=900&q=85', demand:1.1 },
  { id:'compass-2019', brand:'Jeep', model:'Compass Limited', year:2019, category:'SUV', price:119500, image:'https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?auto=format&fit=crop&w=900&q=85', demand:1.13 },
  { id:'bmw-320-2016', brand:'BMW', model:'320i Sport GP', year:2016, category:'Premium', price:139000, image:'https://images.unsplash.com/photo-1555215695-3004980ad54e?auto=format&fit=crop&w=900&q=85', demand:1.2 },
  { id:'audi-a3-2018', brand:'Audi', model:'A3 Sedan', year:2018, category:'Premium', price:126000, image:'https://images.unsplash.com/photo-1603584173870-7f23f4498c9d?auto=format&fit=crop&w=900&q=85', demand:1.16 },
  { id:'hilux-2017', brand:'Toyota', model:'Hilux SRX', year:2017, category:'Picape', price:178000, image:'https://images.unsplash.com/photo-1551830820-330a71b99659?auto=format&fit=crop&w=900&q=85', demand:1.15 },
  { id:'ranger-2021', brand:'Ford', model:'Ranger XLT', year:2021, category:'Picape', price:169000, image:'https://images.unsplash.com/photo-1583121274602-3e2820c69888?auto=format&fit=crop&w=900&q=85', demand:1.1 },
  { id:'kwid-2022', brand:'Renault', model:'Kwid Outsider', year:2022, category:'Popular', price:52900, image:'https://images.unsplash.com/photo-1549317661-bd32c8ce0db2?auto=format&fit=crop&w=900&q=85', demand:1.05 },
  { id:'polo-2020', brand:'Volkswagen', model:'Polo Highline', year:2020, category:'Hatch', price:79900, image:'https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=900&q=85', demand:1.09 },
  { id:'porsche-cayenne-2017', brand:'Porsche', model:'Cayenne E-Hybrid', year:2017, category:'Premium SUV', price:319000, image:'https://images.unsplash.com/photo-1614200187524-dc4b892acf16?auto=format&fit=crop&w=900&q=85', demand:1.24 },
];
export const starterOffers = [
  { id:'offer-1', name:'Mariana Costa', detail:'Procura um SUV familiar para viajar.', vehicle:'Jeep Compass Limited 2019', price:116000, tone:'Boa oportunidade', icon:'M' },
  { id:'offer-2', name:'Rafael Martins', detail:'Quer trocar de carro e completar em dinheiro.', vehicle:'Honda Civic Touring 2017', price:92000, tone:'Negociação equilibrada', icon:'R' },
  { id:'offer-3', name:'Eduardo Nunes', detail:'Está com pressa para vender o veículo.', vehicle:'BMW 320i Sport GP 2016', price:108000, tone:'Oferta agressiva', icon:'E' },
];
export const initialGame = {
  level:1, xp:0, cash:250000, reputation:0, division:'Bronze',
  dealership:{name:'Garagem 44K',level:1},
  inventory:[], sales:0, totalProfit:0, day:1, completedMissions:[],
  acceptedOffers:[], employees:[], expenses:[], auctionBids:0,
};
