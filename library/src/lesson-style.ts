export const style = `
*{box-sizing:border-box}
dialog{position:fixed;inset:0;width:100vw;height:100dvh;max-width:none;max-height:none;border:none;padding:0;margin:0;background:#0e426f;color:#fff;font:16px/1.6 system-ui,"PingFang HK",sans-serif;overflow:hidden;isolation:isolate;--orange:#ffac32;--side:6vw}
dialog::backdrop{background:#0c233a}
.wall,.wash,video,.live,.burst{pointer-events:none;position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.wall{background:linear-gradient(145deg,#437fc4,#6ac6db);background-size:cover;background-position:center}
video{transform:scaleX(-1);visibility:hidden}
.camera.running video{visibility:visible}
.wash{background:linear-gradient(90deg,#041b35e8 0%,#0b325bb5 36%,#07457745 74%),linear-gradient(0deg,#041933ba,transparent 36%,transparent 77%,#0a254657)}
.running .wash{background:linear-gradient(90deg,#051e39ef,#0d2847bb 35%,#0c284451 62%),linear-gradient(0deg,#031b36bf,transparent 40%,#06244450)}
button{cursor:pointer;color:inherit;font:inherit;font-size:15px;font-weight:600;display:inline-flex;align-items:center;justify-content:center;gap:9px;border:none;background:none;border-radius:24px;padding:10px 15px}
button:hover{background:#fff2}button:focus-visible{outline:3px solid #ffe092;outline-offset:2px}
svg{width:19px;height:19px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
header,nav,.badge,.group,.headline,.indicator,.guide,.rail,.rail li,.action{display:flex;align-items:center}
header{position:absolute;left:var(--side);right:var(--side);top:4vh;justify-content:space-between;z-index:3}
.badge{gap:15px;font-size:16px;font-weight:600;letter-spacing:1.5px;text-shadow:0 1px 6px #09243a}
.badge b{font:italic 900 32px/1 system-ui;letter-spacing:-1.6px;border-right:1px solid #ffffff7a;padding-right:18px}
.badge i,.headline i{width:20px;height:20px;border:4px solid white;transform:rotate(45deg);display:grid;place-items:center}
.badge i:after{content:"";background:var(--orange);width:6px;height:6px}
nav{gap:10px}nav>button,.group{background:#0a254d8c;border:1px solid #fff6;backdrop-filter:blur(14px)}
.group{padding:3px;border-radius:28px}
.group button{padding:7px 14px}
.group button[aria-pressed=true]{background:white;color:#17344f}
nav>button{height:44px}
nav>button:hover{background:#09213cbf}
.mute,.lang{width:45px;padding:0}
.lesson{position:absolute;left:var(--side);top:48%;width:42%;transform:translateY(-50%);z-index:1}
.headline{color:#ffbe58;gap:13px;font-weight:700;font-size:15px;letter-spacing:2px;text-transform:uppercase}
.headline i{width:10px;height:10px;border:0;background:var(--orange);box-shadow:0 0 0 3px #ffac3255;margin:0 4px}
h1{font-size:clamp(36px,4.3vw,82px);font-weight:750;line-height:1.18;letter-spacing:-.025em;margin:20px 0 18px;text-shadow:0 3px 14px #061e4133;text-wrap:balance}
p{font-size:clamp(16px,1.37vw,23px);max-width:25em;line-height:1.8;margin:0 0 26px;color:#f4faff;text-shadow:0 1px 6px #06284b99}
.action{gap:12px;flex-wrap:wrap}
.start{background:linear-gradient(100deg,#ff9919,#ffbd45);color:#172634;font-weight:750;border-radius:9px;padding:16px 24px;font-size:17px;gap:13px;box-shadow:0 5px 24px #e383152b}
.start:hover{background:#ffc568}
.start:disabled{opacity:.8;cursor:wait}
.start svg:last-child{margin-left:15px}
.indicator{gap:8px;font-size:14px;font-weight:500;margin-top:19px;color:#ebf7ff;text-shadow:0 1px 4px #021729}
.indicator i{width:9px;height:9px;border-radius:50%;background:#ffb542;box-shadow:0 0 10px currentColor}
.indicator.ok i{background:#6afbd7}
.error{color:#ffe19e;max-width:31em;font-size:15px;margin-top:15px}
.holo{position:absolute;top:48%;left:69%;width:min(39vw,60vh);aspect-ratio:1;transform:translate(-50%,-50%);pointer-events:none;border-radius:50%;background:radial-gradient(ellipse,#047ecc6b,#04578838 65%,transparent 70%);filter:drop-shadow(0 2px 12px #0d477b66)}
.holo:before,.holo:after,.ring{content:"";position:absolute;inset:3%;border-radius:50%;border:1px solid #def8ffee}
.holo:after{inset:6%;background:repeating-conic-gradient(#e6f7ff 0deg 0.55deg,transparent .6deg 4deg);mask:radial-gradient(closest-side,transparent 97%,black 97.5%);border:none}
.ring{inset:0;border:3px solid transparent;border-top-color:#ffbe58;border-bottom-color:#ffbe58;transform:rotate(-30deg);clip-path:polygon(41% 0%,59% 0%,59% 100%,41% 100%)}
.hand{position:absolute;inset:0;width:100%;height:100%;filter:drop-shadow(0 14px 15px #062b5290)}
.holo label{position:absolute;top:103%;width:100%;text-align:center;font:600 12px system-ui;letter-spacing:3px;text-shadow:0 1px 5px #001b33}
.running .lesson{z-index:3;text-shadow:0 1px 6px #031c36;width:32%;top:31%}
.running h1{font-size:clamp(26px,3vw,60px);margin:12px 0}
.running p{font-size:clamp(15px,1.24vw,21px);margin-bottom:8px}
.running .holo{z-index:3;left:calc(var(--side) + min(12vw,14vh));width:min(24vw,28vh);top:64%}
.running .indicator{margin-top:6px}
.rail{position:absolute;z-index:3;left:var(--side);right:var(--side);bottom:5%;list-style:none;margin:0;padding:0;justify-content:space-between;gap:0;text-shadow:0 2px 4px #07213f}
.rail li{position:relative;flex-direction:column;gap:9px;flex:1;font-size:14px;color:#e1edf8;font-weight:500}
.rail li:not(:last-child):after{content:'';position:absolute;top:15px;left:calc(50% + 24px);width:calc(100% - 48px);height:1px;background:#fff6}
.rail li.done:after{background:#ffb54b}
.rail i{display:grid;place-items:center;font:600 13px system-ui;width:32px;height:32px;background:#123351ad;border:1px solid #fff9;border-radius:50%;text-shadow:none}
.rail .current{color:#fff;font-weight:750}
.rail .current i,.rail .done i{color:#102a42;background:#ffb337;border-color:#ffcf73;box-shadow:0 0 0 4px #ffa12145}
.rail .done i{box-shadow:none}
.live,.burst{pointer-events:none;z-index:2}
.target,.destination,.menu,.success{position:absolute;left:56%;top:49%;transform:translate(-50%,-50%);text-shadow:0 1px 5px #00263e}
.target,.destination{display:grid;place-items:center;width:clamp(94px,10vw,168px);aspect-ratio:1;border-radius:50%;border:3px solid #ffbf4b;box-shadow:inset 0 0 22px #ffad3255,0 0 0 6px #fff5,0 0 40px #ffbd3966;background:#0824457d}
.target i{width:42%;aspect-ratio:1;transform:rotate(45deg);background:#ffb033;box-shadow:0 0 0 4px #fff,0 0 24px #ffac38}
.grabbed{z-index:1}.grabbed i{background:#77ffdf}
.destination{left:79%;border:3px dashed white;box-shadow:none;font-weight:700}
.menu{left:68%;min-width:170px;display:grid;gap:2px;color:#444;text-shadow:none}
.menu b{padding:10px 14px;background:#ffffffed}
.menu b:nth-child(2){background:#eda900;color:#fff;position:relative}.menu b:nth-child(2):before{content:'';position:absolute;left:-17px;top:0;height:100%;width:18px;background:#eda900;clip-path:polygon(0 50%,100% 23%,100% 77%)}
.success{z-index:4;top:52%;left:66%;border-radius:40px;background:#133559e6;color:white;padding:13px 28px;font-size:21px;font-weight:700;border:2px solid #ffcf72}
[hidden]{display:none!important}
@media(max-width:900px){dialog{--side:4vw}.badge span{display:none}.group button,button{padding:8px 11px}.rail li{font-size:12px}.running .lesson{width:38%}}
@media(max-width:650px),(max-aspect-ratio:4/5){
 header{top:2vh;flex-wrap:wrap;justify-content:center}.badge{display:none}nav{gap:4px}.group button,button{font-size:12px;padding:6px 10px;gap:5px}nav>button{height:36px}.mute,.lang{width:35px}
 .holo{width:min(54vw,29vh);top:26%;left:50%}.holo label{display:none}.lesson,.running .lesson{top:64%;width:92%;text-align:center}.headline,.action,.indicator{justify-content:center}.headline{font-size:12px}h1{font-size:29px;margin:9px 0}p{margin:0 auto 15px;font-size:15px}.indicator{font-size:13px;margin-top:10px}.start{font-size:15px;padding:12px 16px}
 .running .lesson{top:20%}.running .holo{left:24%;top:62%;width:36vw}.target,.destination{left:52%;width:21vw}.destination{left:82%}
 .rail{bottom:4vh}.rail li span{display:none}.rail i{width:26px;height:26px}.rail li:not(:last-child):after{display:none}
}
@media(max-height:590px) and (orientation:landscape){.holo{width:42vh}.running .holo{top:68%;width:20vh}.holo label,.rail li span,.badge span{display:none}.running .lesson{top:34%}.lesson{top:51%}h1{font-size:26px;margin:6px 0}p{font-size:14px;margin-bottom:7px}.indicator{font-size:12px;margin-top:4px}.start{padding:9px 14px}}
`
