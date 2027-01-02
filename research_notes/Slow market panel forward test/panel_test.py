"""Slow-market panel, simulation only. It reads public Kalshi data and the saved answers; there is no order code here.
  python3 panel_test.py save    gather the brains' answers and the prices at that moment into predictions.json (refuses to run twice)
  python3 panel_test.py score   look up results and score them by RULES.md"""
import json,sys,os,time,glob,datetime as dt,urllib.request,urllib.parse
B='https://api.elections.kalshi.com/trade-api/v2'; HERE=os.path.dirname(os.path.abspath(__file__)); P=lambda f:os.path.join(HERE,f); BR=('fact_finder','optimist','skeptic'); fee=lambda p:.07*p*(1-p); f=lambda x:float(x) if x not in (None,'') else None
def markets(T):
    M={}
    for i in range(0,len(T),50):
        u=B+'/markets?'+urllib.parse.urlencode(dict(tickers=','.join(T[i:i+50]),limit=200))
        for a in range(8):
            try: d=json.load(urllib.request.urlopen(u,timeout=30)); break
            except Exception as e: print('waiting:',e); time.sleep(4)
        else: raise SystemExit('Kalshi did not answer; nothing was saved')
        M.update({m['ticker']:m for m in d['markets']}); time.sleep(.5)
    return M
GROUPS=(('Critics Choice','critics'),('Golden Globe','globes'),('Actor Award','actor awards'),('Hot 100','billboard'),('Netflix','netflix'),('raffic through','ships'),('Hormuz','ships'),('Jobs numbers','jobs'),('Unemployment','jobs'),('(Vercel)','ai usage'),('card spend','card and foot traffic'),('foot traffic','card and foot traffic'))
group=lambda q:next((g for k,g in GROUPS if k in q['title']),q['id'])
def save():
    if os.path.exists(P('predictions.json')): raise SystemExit('predictions.json is already there: predictions are never overwritten')
    Q=json.load(open(P('questions.json')))['questions']; A={b:{} for b in BR}
    for b in BR:
        for g in glob.glob(P('answers/%s__*.json'%b)):
            for r in json.load(open(g)):
                assert .0<r['p_yes']<1 and r['id'] not in A[b],(b,r['id']); A[b][r['id']]=r
        miss=[q['id'] for q in Q if q['id'] not in A[b]]; assert not miss,(b,'missing',miss)
    M=markets([q['ticker'] for q in Q]); out=[]
    for q in Q:
        m=M[q['ticker']]; out.append(dict(id=q['id'],ticker=q['ticker'],title=q['title'],yes_means=q['yes_means'],group=group(q),decided=q['decided'],status=m['status'],bid=f(m['yes_bid_dollars']),ask=f(m['yes_ask_dollars']),bid_frozen=q['bid'],ask_frozen=q['ask'],p={b:A[b][q['id']]['p_yes'] for b in BR},why={b:A[b][q['id']]['why'] for b in BR},conf={b:A[b][q['id']]['confidence'] for b in BR},saw={b:bool(A[b][q['id']]['saw_price']) for b in BR}))
    json.dump(dict(saved_at=dt.datetime.now(dt.timezone.utc).isoformat(),rows=out),open(P('predictions.json'),'w'),indent=1,ensure_ascii=False); print('saved',len(out),'questions')
def picks(r):
    """side -> (cost, {rule: bool})"""
    o={}
    for side in ('yes','no'):
        c=r['ask'] if side=='yes' else 1-r['bid']; c+=fee(c); v=[(x if side=='yes' else 1-x)-c>=.05-1e-9 for x in r['p'].values()]; av=sum(r['p'].values())/3; av=av if side=='yes' else 1-av
        mid=(r['bid']+r['ask'])/2; o[side]=(c,{'ALL AGREE':all(v),'MAJORITY':sum(v)>=2,'AVERAGE':av-c>=.05-1e-9,'always the favourite':(mid>=.5)==(side=='yes')})
    return o
def score(res=None,quiet=False):
    d=json.load(open(P('predictions.json'))); R=d['rows']
    if res is None: M=markets([r['ticker'] for r in R]); res={r['id']:M.get(r['ticker'],{}).get('result') for r in R}
    R=[r for r in R if r['bid'] and r['ask'] and r['ask']<1]; ok=[r for r in R if res.get(r['id']) in ('yes','no')]; left=[r['id'] for r in d['rows'] if r not in ok]; out={'scored':len(ok),'left_out':left}
    if not ok: print('nothing decided yet'); return out
    def miss(fn,rows): return sum((fn(r)-(res[r['id']]=='yes'))**2 for r in rows)/len(rows)
    mid=lambda r:(r['bid']+r['ask'])/2; av=lambda r:sum(r['p'].values())/3; F={'Kalshi price':mid,**{b:(lambda r,b=b:r['p'][b]) for b in BR},'average of three':av,'half average, half price':lambda r:(av(r)+mid(r))/2}
    out['miss']={k:round(miss(v,ok),4) for k,v in F.items()}; cl=[r for r in ok if not any(r['saw'].values())]; out['miss_no_price_seen']={k:round(miss(v,cl),4) for k,v in F.items()} if cl else None; out['no_price_seen']=len(cl); out['bets']={}
    for rule in ('ALL AGREE','MAJORITY','AVERAGE','always the favourite'):
        L=[(r['group'],(1/c if res[r['id']]==s else 0)-1) for r in ok for s,(c,v) in picks(r).items() if v[rule]]; n=len(L); t=sum(x for _,x in L); G={}
        for g,x in L: G.setdefault(g,[]).append(x-(t/n))
        out['bets'][rule]=dict(bets=n,won=sum(x>0 for _,x in L),profit=round(t,2),luck_range=round(sum(sum(v)**2 for v in G.values())**.5,2) if n else 0,groups=len(G))
    out['verdict']='encouraging' if out['miss']['half average, half price']<out['miss']['Kalshi price'] and out['bets']['ALL AGREE']['profit']>0 else 'not encouraging'
    if not quiet: print(json.dumps(out,indent=1)); json.dump(dict(scored_at=dt.datetime.now(dt.timezone.utc).isoformat(),results=res,**out),open(P('score.json'),'w'),indent=1)
    return out
if __name__=='__main__': {'save':save,'score':score}[sys.argv[1]]()
