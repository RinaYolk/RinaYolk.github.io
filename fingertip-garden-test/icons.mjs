const paths={
scene:'M3 6Q3 4 5 4H19Q21 4 21 6V18Q21 20 19 20H5Q3 20 3 18ZM3 16L9 10L14 15L17 12L21 16M14.5 8a1.6 1.6 0 1 0 3.2 0a1.6 1.6 0 1 0-3.2 0',
instrument:'M9 17V6l11-3v11M9 17a3 3 0 1 1-6 0 3 3 0 1 1 6 0M20 14a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
whole:'M5 10v4m4-9v14m5-11v8m5-6v4',
back:'M5 12h14m-6-6 6 6-6 6',
sound:'M4 10v4m4-8v12m4-15v18m4-14v10m4-8v6',
mute:'M3 9h4l5-4v14l-5-4H3zM16 9l6 6m-6 0 6-6',
full:'M8 4H4v4m12-4h4v4M8 20H4v-4m12 4h4v-4',
mouse:'M5 9a7 7 0 0 1 14 0v6a7 7 0 0 1-14 0ZM12 6v4',
library:'M4 13h16l-2 8H6zM12 13Q11 5 3 6Q4 12 12 11Q12 3 20 3Q20 10 12 10',
enter:'M12 21Q12 13 8 10M12 16Q3 16 3 6Q12 6 12 16Q12 4 21 3Q21 13 12 13',
exit:'M20 12H4m7-7-7 7 7 7',
night:'M20 15A9 9 0 0 1 9 4a9 9 0 1 0 11 11ZM17 2q0 5 4 5-4 0-4 5 0-5-4-5 4 0 4-5Z',
sun:'M7 12a5 5 0 1 0 10 0 5 5 0 1 0-10 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1',
camera:'M2 8q0-2 2-2h3l2-3h6l2 3h3q2 0 2 2v10q0 2-2 2H4q-2 0-2-2ZM8 13a4 4 0 1 0 8 0 4 4 0 1 0-8 0',
guide:'M12 6Q8 3 2 5V20Q8 18 12 21Q16 18 22 20V5Q16 3 12 6V21',
songs:'M9 17V6l11-3v11M9 17a3 3 0 1 1-6 0 3 3 0 1 1 6 0M20 14a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
undo:'M9 5 3 11l6 6M4 11h11q6 0 6 8',
replay:'M4 12a8 8 0 1 0 8-8Q7 4 4 8M4 3v5h5m2 1v6l5-3z',
save:'M4 4h13l3 3v13H4zM8 4v6h8V4M8 20v-6h8v6',
more:'M4 12a1 1 0 1 1 2 0 1 1 0 1 1-2 0M11 12a1 1 0 1 1 2 0 1 1 0 1 1-2 0M18 12a1 1 0 1 1 2 0 1 1 0 1 1-2 0',
harvest:'M12 19Q2 18 2 8Q12 9 12 19Q22 18 22 8Q12 9 12 19ZM7 9Q8 5 12 2Q16 5 17 9M6 21h12',
hide:'M2 12Q12-2 22 12Q12 26 2 12ZM9 12a3 3 0 1 0 6 0 3 3 0 1 0-6 0',
flower:'M12 14C2 14 6 6 5 3Q10 4 12 9Q14 4 19 3C18 6 22 14 12 14V22M12 21Q11 16 5 16Q6 21 12 21M9 5l3-3 3 3',
leaf:'M6 18Q-2 5 21 3Q21 23 6 18ZM3 22 16 8M10 15V9m-1 7h7',
fly:'M12 13C-1-7 0 11 6 14C0 20 8 24 12 15C16 24 24 20 18 14C24 11 25-7 12 13ZM10 5l2 3 2-3',
star:'M10 3Q10 13 2 13Q10 13 10 22Q10 13 18 13Q10 13 10 3ZM18 2v6m-3-3h6',
rain:'M12 2C10 6 5 11 5 15a7 7 0 0 0 14 0C19 11 14 6 12 2ZM8 15q0 3 3 3',
close:'M6 6l12 12M6 18 18 6',
pause:'M8 5v14m8-14v14',play:'M6 4v16l13-8Z',end:'M5 5h14v14H5Z',
hug:'M12 21C-9 7 8-2 12 7C16-2 33 7 12 21Z',
hand:'M7 14V5a1.5 1.5 0 0 1 3 0v6-8a1.5 1.5 0 0 1 3 0v8-7a1.5 1.5 0 0 1 3 0v8-5a1.5 1.5 0 0 1 3 0v9Q19 22 12 22Q8 22 5 16L2 12Q3 9 7 14Z'}
export const icon=k=>paths[k]?'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+paths[k]+'"/></svg>':''
export function decorate(b,k=b.dataset.a,label=b.textContent){
 b.innerHTML=icon(k)+(label?'<span>'+label+'</span>':'')
 if(label||b.title)b.setAttribute('aria-label',label||b.title)
}
