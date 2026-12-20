'use strict'
// La dirección principal es la de Vercel: quien entre por GitHub Pages va para allá.
if(location.hostname === 'elite0974.github.io'){
    location.replace('https://web74.vercel.app' + location.pathname.replace(/^\/web74/, '') + location.search + location.hash)
}
