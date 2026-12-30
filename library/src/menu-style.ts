export const menuCSS = `
@font-face{font-family:BroLocal;src:local("SAO UI"),local("SAO UI Regular"),local("SAOUI-Regular")}
.bro-menu{
 --gold:#eda900;--ink:#454545;--silver:#b7b7b7;
 position:fixed;top:0;left:0;z-index:32;transform-origin:0 0;
 color:var(--ink);font:500 12.5px/1.2 BroLocal,"Barlow Condensed","Arial Narrow","PingFang HK","Noto Sans CJK HK",sans-serif;
 user-select:none;touch-action:none;pointer-events:none
}
.bro-menu[hidden]{display:none}
.bro-menu *{box-sizing:border-box}
.bro-menu button{
 font:inherit;color:inherit;border:none;box-shadow:none;padding:0;margin:0;
 position:relative;display:flex;align-items:center;justify-content:center;
 cursor:pointer;pointer-events:auto;gap:0;transition:none;letter-spacing:normal;
 background:transparent;scale:1;touch-action:none
}
.bro-menu button:focus-visible{outline:1.5px solid #874e04;outline-offset:3px}
.bro-menu svg{display:block;flex:none;width:100%;height:100%;fill:currentColor}
.bro-menu .bro-tier{position:absolute;display:flex;flex-direction:column;gap:2px}
.bro-menu .bro-rail{gap:11px}
.bro-menu .bro-rail button{width:52px;height:52px;cursor:grab;border-radius:50%;color:var(--silver)}
.bro-menu .bro-rail button:active{cursor:grabbing}
.bro-menu .bro-rail button:before{content:"";position:absolute;inset:3px;border-radius:50%}
.bro-menu .bro-rail button[aria-pressed=true]{color:white;box-shadow:inset 0 0 0 1px var(--gold)}
.bro-menu .bro-rail button[aria-pressed=true]:before{background:var(--gold)}
.bro-menu .bro-rail button[aria-pressed=false]:is(:hover,[data-bro-hover],:focus-visible){color:var(--gold)}
.bro-menu .bro-rail .bro-glyph{position:relative;width:30px;height:30px}
.bro-menu .bro-rail [aria-pressed=true] .bro-glyph{width:25px;height:25px}
.bro-menu .bro-list button{
 width:141px;height:36px;justify-content:flex-start;padding:0 7px 0 11px;gap:7px;
 background:rgba(249,249,249,.9);text-align:left;white-space:nowrap;
}
.bro-menu .bro-leaves .bro-label:lang(zh){font-size:11px}
.bro-menu .bro-list .bro-label{overflow:hidden;text-overflow:ellipsis;line-height:1.4}
.bro-menu .bro-glyph{
 display:inline-flex;flex:none;align-items:center;justify-content:center;
 width:20px;height:20px;border-radius:50%;font:600 12px/1 sans-serif
}
.bro-menu .bro-list .bro-glyph,.bro-detail .bro-glyph{background:var(--ink);color:white;padding:3px}
.bro-menu .bro-list [aria-pressed=true]{color:white;background:var(--gold)}
.bro-menu .bro-list [aria-pressed=true] .bro-glyph{background:white;color:var(--gold)}
.bro-menu .bro-list button[aria-pressed=false]:is(:hover,[data-bro-hover],:focus-visible){background:#fce9b1;color:#704e09}
.bro-menu .bro-branch.bro-aligned [aria-pressed=true]:before{
 content:"";position:absolute;left:-18px;top:8px;
 border:solid transparent;border-width:10px 18px 10px 0;border-right-color:var(--gold)
}
.bro-menu .bro-leaves:before{
 content:"";position:absolute;left:-5px;background:#bdbdbd;width:1px;top:0;bottom:0;
 box-shadow:0 0 3px 1px #0003
}
.bro-menu .bro-leaves.bro-aligned [aria-pressed=true]:after{
 content:"";position:absolute;top:10px;left:-18px;width:18px;height:16px;
 background:radial-gradient(circle at 11px 8px,#666 1.4px,transparent 1.7px),white;
 clip-path:polygon(0 50%,100% 0,100% 100%)
}
.bro-menu .bro-card{
 position:absolute;width:198px;height:344px;top:0;left:0;background:rgba(251,251,251,.96);
 border:1px solid #aaa;border-radius:1px;box-shadow:0 1px 4px #0004;
 pointer-events:auto
}
.bro-menu .bro-card:after{
 content:"";position:absolute;left:100%;top:calc(var(--arrow) - 9px);
 border:solid transparent;border-width:9px 0 9px 17px;border-left-color:#fbfbfb;
 filter:drop-shadow(1px 0 1px #0006)
}
.bro-menu .bro-name{
 text-align:center;line-height:34px;font-size:15px;height:35px;margin:0 13px;
 border-bottom:1px solid #777;overflow:hidden;white-space:nowrap;text-overflow:ellipsis
}
.bro-menu .bro-figure{position:relative;height:193px}
.bro-menu .bro-figure svg{position:absolute;left:72px;top:37px;width:52px;height:124px;color:#595959}
.bro-menu .bro-figure:before{
 content:"";position:absolute;left:63px;top:151px;width:70px;height:19px;
 background:radial-gradient(ellipse,#0005,transparent 70%)
}
.bro-menu .bro-slot{
 position:absolute;width:17px;height:17px;transform:translate(-50%,-50%);
 border-radius:50%;background:#474747;border:1px solid #fff;box-shadow:0 0 0 1px #626262
}
.bro-menu .bro-slot.marked{background:var(--gold)}
.bro-menu .bro-detail{
 position:relative;background:rgba(211,211,211,.93);height:114px;padding:10px 10px 6px 14px
}
.bro-menu .bro-detail:before{content:"";position:absolute;top:0;left:18px;border:solid transparent;border-width:6px 6px 0;border-top-color:#fbfbfb}
.bro-menu .bro-title{display:flex;align-items:center;gap:7px;font-size:13px;height:21px}
.bro-menu .bro-description{font-size:10px;line-height:1.44;white-space:pre-line;text-align:left;margin:4px 0 0 27px;overflow-wrap:anywhere}
.bro-menu .bro-description:lang(en){font-size:11.5px;line-height:1.22}
.bro-menu.bro-portrait .bro-card{top:0!important;left:50%;translate:-50% 0}
.bro-menu.bro-portrait .bro-card:after{display:none}
.bro-menu.bro-portrait .bro-tier{translate:-223px 354px}
.bro-menu.bro-landscape{--silver:#fff}
.bro-landscape .bro-rail button{filter:drop-shadow(0 1px 2px #0006)}
.bro-landscape .bro-list{box-shadow:0 2px 6px #0002}
`
