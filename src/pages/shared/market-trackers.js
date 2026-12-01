const marketTrackers=[
 ['CoinMarketCap','Listing link pending',null],
 ['CoinGecko','Independent NUMN market information',network.coingecko],
 ['LiveCoinWatch','Independent NUMN market information','https://www.livecoinwatch.com/price/Numen-NUMN'],
 ['CoinPaprika','Independent NUMN market information','https://coinpaprika.com/coin/numn-numen'],
 ['Blockspot.io','Independent NUMN coin information',network.blockspot],
 ['GeckoTerminal','NUMN/USDC on Base','https://www.geckoterminal.com/base/pools/0x81fc60b77e91699001fbb45265774ffc1767806d'],
 ['DEXTools','NUMN/USDC on Base','https://www.dextools.io/app/base/pair-explorer/0x81fc60b77e91699001fbb45265774ffc1767806d']
];
function marketLogo(name){
 if(name==='Blockspot.io')return `<span class="market-brand" aria-hidden="true"><img src="/assets/blockspot-logo.png" alt="" loading="lazy" style="width:100%;height:100%;object-fit:contain"></span>`;
 if(name==='CoinPaprika')return `<span class="market-brand" aria-hidden="true"><img src="/assets/coinpaprika-icon.png" alt="" loading="lazy" style="width:100%;height:100%;object-fit:contain"></span>`;
 const domains={'LiveCoinWatch':'livecoinwatch.com','CoinGecko':'coingecko.com','CoinMarketCap':'coinmarketcap.com','Uniswap':'uniswap.org','GeckoTerminal':'geckoterminal.com','DEXTools':'dextools.io'};
 const domain=domains[name];
 if(!domain)return `<span class="market-brand-fallback" aria-hidden="true">N</span>`;
 const initials={'LiveCoinWatch':'LCW','CoinGecko':'CG','CoinMarketCap':'CMC','Uniswap':'UNI','GeckoTerminal':'GT','DEXTools':'DEX'}[name];
 return `<span class="market-brand" aria-hidden="true"><span class="market-brand-fallback">${initials}</span><img src="https://www.google.com/s2/favicons?domain=${domain}&sz=128" alt="" loading="lazy" onerror="this.style.display='none'"></span>`;
}
