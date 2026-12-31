function drawBall(){
  const colors=[
    ['#ff9596','#ff1539','#aa0032','#620329'],
    ['#8cfff3','#00cbb2','#007d81','#00405b'],
    ['#ffea85','#ffa615','#ed5105','#a21c0c'],
    ['#f8a7ff','#bf37ff','#8024c4','#330671'],
    ['#d8ff97','#75d323','#20803e','#02453a']
  ]
  lastColor=(lastColor+1+Math.floor(Math.random()*(colors.length-1)))%colors.length
  const c=colors[lastColor]
  const patterns=[
    Array.from({length:6},(_,i)=>'<path transform="rotate('+i*60+')" d="M0 0V-55M-13-39 0-26 13-39"/>').join(''),
    '<path d="m0-56 16 36 39 4-30 26 9 40L0 29l-34 21 9-40-30-26 39-4Z" fill="#fff6ce"/>',
    '<path d="M-27 41Q-51 37-40 14L-18-26Q0-56 18-26L40 14Q51 37 27 41ZM0-36V-51M-44 23Q0 4 44 23M-10 43Q0 62 10 43"/>',
    '<path d="M0-54-28-16H-14L-38 9H-19L-48 39H48L19 9H38L14-16H28ZM0 39V53" fill="#fff6ce"/>'
  ]
  ball.innerHTML=`<svg viewBox="-100 -100 200 200">
    <defs>
      <radialGradient id="shine" cx=".32" cy=".23" r=".8">
        <stop stop-color="${c[0]}"/><stop offset=".39" stop-color="${c[1]}"/>
        <stop offset=".84" stop-color="${c[2]}"/><stop offset=".96" stop-color="${c[3]}"/><stop offset="1" stop-color="${c[1]}"/>
      </radialGradient>
      <linearGradient id="metal"><stop stop-color="#eb8e09"/><stop offset=".4" stop-color="#fffcc6"/><stop offset=".85" stop-color="#ffcf3d"/><stop offset="1" stop-color="#be5c06"/></linearGradient>
    </defs>
    <circle cy="-119" r="13" stroke="#ffda4d" stroke-width="6"/>
    <rect x="-23" y="-116" width="46" height="28" rx="7" fill="url(#metal)"/>
    <circle r="98" fill="url(#shine)" stroke="#fffae4" stroke-width="4"/>
    <g stroke="#fffada" stroke-width="8">${patterns[(game.hits+game.num-1)%patterns.length]}</g>
    <g fill="white"><ellipse cx="-4" cy="-78" rx="29" ry="9" opacity=".7" transform="rotate(-34)"/>
    <circle cx="-69" cy="-33" r="6" opacity=".84"/><circle cx="62" cy="28" r="4"/><circle cx="52" cy="-47" r="5"/></g>
    <path d="M-53 63Q0 111 62 54" stroke="white" opacity=".29" stroke-width="7"/>
    </svg>`
}