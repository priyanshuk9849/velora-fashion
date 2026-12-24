'use strict';
// Fictional catalog: 36 new design families, each in nine clearly labelled colorways.
const VELORA_COLORS=[
 ['Ivory','#ece6d7','grayscale(.55) brightness(1.08)'],
 ['Sand','#bfaa87','grayscale(1) sepia(.75) saturate(1.15) brightness(.89)'],
 ['Charcoal','#414341','grayscale(1) brightness(.34) contrast(1.18)'],
 ['Olive','#667450','grayscale(1) sepia(1) hue-rotate(30deg) saturate(1.8) brightness(.57)'],
 ['Navy','#354662','grayscale(1) sepia(1) hue-rotate(165deg) saturate(2) brightness(.52)'],
 ['Rose','#c799a1','grayscale(1) sepia(1) hue-rotate(280deg) saturate(1.5) brightness(.87)'],
 ['Rust','#a05f42','grayscale(1) sepia(1) hue-rotate(337deg) saturate(2.8) brightness(.68)'],
 ['Plum','#6e526d','grayscale(1) sepia(1) hue-rotate(239deg) saturate(1.5) brightness(.54)'],
 ['Sage','#a0ad95','grayscale(1) sepia(.7) hue-rotate(45deg) saturate(1.3) brightness(.89)']
];
const VELORA_DESIGNS=[
 ['W01','Sculpt Tailored Blazer','Women','Tailoring',4899,'top'],['W02','Drape Wrap Midi Dress','Women','Dresses',3799,'dress'],['W03','Coastal Linen Shirt','Women','Shirts',2399,'top'],['W04','Contour Rib Tank','Women','Tops',1399,'top'],
 ['W05','Cloud V-Neck Knit','Women','Knitwear',2599,'top'],['W06','Studio Pleated Midi Skirt','Women','Bottoms',2799,'bottom'],['W07','Fluid Wide-Leg Trouser','Women','Bottoms',2999,'bottom'],['W08','Muse Shift Dress','Women','Dresses',3299,'dress'],
 ['W09','Heritage Long Trench','Women','Outerwear',6899,'dress'],['W10','Sunday Oversized Cardigan','Women','Knitwear',3199,'top'],['W11','Cropped Denim Jacket','Women','Outerwear',3599,'top'],['W12','Belted Shirt Dress','Women','Dresses',3999,'dress'],
 ['M01','Essential Cotton Tee','Men','Tops',1299,'top'],['M02','Piqué Studio Polo','Men','Shirts',1899,'top'],['M03','Breeze Linen Shirt','Men','Shirts',2499,'top'],['M04','Field Utility Overshirt','Men','Shirts',2899,'top'],
 ['M05','Afterhours Zip Hoodie','Men','Knitwear',2799,'top'],['M06','Cable Knit Pullover','Men','Knitwear',3199,'top'],['M07','Flight Bomber Jacket','Men','Outerwear',3999,'top'],['M08','City Tailored Blazer','Men','Tailoring',5499,'top'],
 ['M09','Everyday Straight Chino','Men','Bottoms',2499,'bottom'],['M10','Resort Tailored Short','Men','Bottoms',1999,'bottom'],['M11','Soft Long-Sleeve Henley','Men','Tops',1699,'top'],['M12','Quilted Layer Gilet','Men','Outerwear',3499,'top'],
 ['A01','Forma Top-Handle Tote','Accessories','Bags',3599,'bag'],['A02','Arc Saddle Shoulder Bag','Accessories','Bags',2999,'bag'],['A03','Cove Bucket Bag','Accessories','Bags',2899,'bag'],['A04','Envelope Crossbody','Accessories','Bags',2699,'bag'],
 ['A05','Studio Court Sneakers','Accessories','Footwear',3799,'shoe'],['A06','Suede City Loafers','Accessories','Footwear',4199,'shoe'],['A07','Everyday Ballet Flats','Accessories','Footwear',2499,'shoe'],['A08','Terrain Ankle Boots','Accessories','Footwear',4599,'shoe'],
 ['A09','Frame Rectangular Shades','Accessories','Eyewear',1599,'face'],['A10','Club Baseball Cap','Accessories','Headwear',1199,'head'],['A11','Soft Linen Scarf','Accessories','Accessories',1399,'scarf'],['A12','Woven Everyday Belt','Accessories','Accessories',1499,'belt']
].map(([baseId,name,category,type,price,kind],i)=>({baseId,name,category,type,price,kind,atlas:Math.floor(i/12),col:i%4,row:Math.floor(i%12/4)}));
const VELORA_EXPANSION=VELORA_COLORS.flatMap(([color,hex,filter],ci)=>VELORA_DESIGNS.flatMap((_,i)=>{
 // Alternate departments so initial page has a balanced collection.
 let d=VELORA_DESIGNS[(i%3)*12+Math.floor(i/3)];
 let sizes=d.kind==='shoe'?['UK 5','UK 6','UK 7','UK 8','UK 9','UK 10']:d.category==='Accessories'?['One size']:d.kind==='bottom'?(d.category==='Women'?['26','28','30','32','34']:['28','30','32','34','36']):d.category==='Women'?['XS','S','M','L','XL']:['S','M','L','XL','XXL'];
 let price=d.price+(ci===0?0:(ci%3)*100), old=(i+ci)%4===0?price+600:0;
 return [{...d,id:d.baseId+'-'+String(ci+1).padStart(2,'0'),color,hex,filter,price,old,sizes,stock:5,badge:ci===0&&i%4===0?'NEW':'',variant:true,description:'A considered '+d.type.toLowerCase()+' design in '+color.toLowerCase()+'. Explore the colorway and adjustable styling preview. Illustrative concept item; not a real sale.'}];
}));
if(typeof module!=='undefined')module.exports={VELORA_COLORS,VELORA_DESIGNS,VELORA_EXPANSION};

// Twenty-four individually art-directed editorial designs in richly varied patterns,
// fabrics and silhouettes. These are not resized duplicates or color-only variants.
const VELORA_CAMPAIGN=[
 ['E01','Emerald Silk Slip Dress','Women','Dresses','Emerald','#1c7258',4299,5299,'COLOR EDIT'],
 ['E02','Orchid Floral Midi','Women','Dresses','Magenta','#a83574',3699,0,'FLORAL'],
 ['E03','Cobalt City Sweatshirt','Men','Streetwear','Cobalt','#2359be',2499,2999,'STREET'],
 ['E04','Terracotta Linen Co-ord','Women','Co-ords','Terracotta','#bb664b',3899,4599,'NEW'],
 ['E05','Noir Embroidered Kurta','Men','Ethnic wear','Black & Gold','#3b3027',3599,0,'OCCASION'],
 ['E06','Scarlet Signature Handbag','Accessories','Bags','Scarlet','#bb2637',3499,4299,'STATEMENT'],
 ['E07','Sapphire Print Saree','Women','Ethnic wear','Sapphire','#164b98',5499,6499,'FESTIVE'],
 ['E08','Sage Utility Jacket','Men','Outerwear','Sage','#7b9572',3399,0,'NEW'],
 ['E09','Bordeaux Velvet Evening Dress','Women','Dresses','Burgundy','#772f42',5299,5999,'AFTER DARK'],
 ['E10','Lagoon Printed Resort Shirt','Men','Shirts','Teal','#208c8c',2299,2799,'RESORT'],
 ['E11','Marigold Crossbody','Accessories','Bags','Mustard','#c48d26',2499,0,'POP COLOR'],
 ['E12','Rosé Embroidered Anarkali','Women','Ethnic wear','Blush','#de9a9f',5999,6999,'FESTIVE'],
 ['E13','Lavender Power Blazer','Women','Tailoring','Lavender','#a88cce',4399,0,'NEW'],
 ['E14','Metro Graphic Tee','Men','Streetwear','Black','#262728',1599,1999,'STREET'],
 ['E15','Tangerine Satin Wrap','Women','Dresses','Orange','#ea7635',3599,4299,'COLOR EDIT'],
 ['E16','Cobalt High Top','Accessories','Footwear','Blue & White','#2c65ba',3799,0,'NEW'],
 ['E17','Rouge Stripe Polo','Men','Knitwear','Red & Ivory','#b53f43',2199,2699,'RETRO'],
 ['E18','Amethyst Shoulder Bag','Accessories','Bags','Purple','#68437f',3299,0,'STATEMENT'],
 ['E19','Turquoise Garden Maxi','Women','Dresses','Turquoise','#2aaba8',3899,4699,'FLORAL'],
 ['E20','Dusty Rose Nehru Jacket','Men','Ethnic wear','Dusty Rose','#ae747d',4499,0,'FESTIVE'],
 ['E21','Verdant Court Sneaker','Accessories','Footwear','Green & White','#488c57',3499,4199,'STREET'],
 ['E22','Midnight Sequin Cocktail','Women','Dresses','Black','#28252d',5599,6599,'AFTER DARK'],
 ['E23','Indigo Vintage Denim','Men','Outerwear','Indigo','#415c8a',3599,0,'VINTAGE'],
 ['E24','Amber Statement Shades','Accessories','Eyewear','Amber','#ad773d',1799,2199,'STATEMENT']
].map(([id,name,category,type,color,hex,price,old,badge],i)=>({id,name,category,type,color,hex,price,old,badge,col:i%4,row:Math.floor(i%12/4),editorialAtlas:Math.floor(i/12),baseId:id,tryon:true,nativeColor:true,atlas:3+Math.floor(i/12),kind:category==='Accessories'?(type==='Bags'?'bag':type==='Footwear'?'shoe':'face'):category==='Women'&&['Dresses','Co-ords','Ethnic wear'].includes(type)?'dress':'top',sizes:category==='Accessories'?(type==='Footwear'?['UK 5','UK 6','UK 7','UK 8','UK 9','UK 10']:['One size']):category==='Women'?['XS','S','M','L','XL']:['S','M','L','XL','XXL'],stock:5,description:'A distinctive '+type.toLowerCase()+' concept piece from the Color in Motion editorial, featuring '+color.toLowerCase()+' styling. Illustrative fashion photography; no real product is sold.'}));
if(typeof module!=='undefined')module.exports.VELORA_CAMPAIGN=VELORA_CAMPAIGN;
