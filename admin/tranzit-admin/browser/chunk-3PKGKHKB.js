function u(c,r,s){let l=n=>{let e=n==null?"":String(n);return/[";\n]/.test(e)?`"${e.replace(/"/g,'""')}"`:e},i=[r,...s].map(n=>n.map(l).join(";")).join(`\r
`),a=new Blob(["\uFEFF"+i],{type:"text/csv;charset=utf-8"}),o=URL.createObjectURL(a),t=document.createElement("a");t.href=o,t.download=c,t.click(),URL.revokeObjectURL(o)}export{u as a};
