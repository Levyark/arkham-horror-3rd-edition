"""Planos consultáveis do arquivo. Não entram na pilha web de Azathoth."""

ARCHIVE_AREAS = {13:'centro',14:'zona_leste',15:'ribeira',16:'cidade_alta',17:'zona_sul'}
WORSHIPPERS = {
    13: ('Drew, o Homem-Lobo',None),
    14: ('Billy Cooper','Delegacia de Polícia'),
    15: ('Herman Collins','Cemitério'),
    16: ('Ruth Turner','Hospital de Sta. Maria'),
    17: ('Alma Hill','Sociedade Histórica'),
}

def heal(life,mind):
    return dict(op='pay',cost='Dinheiro',n=1,then=[dict(op='heal',life=life,mind=mind,self=True)])

def check(skill,prize):
    return dict(op='test',skill=skill,mod=0,**{'pass':[prize],'fail':[]})

def shop(trait,single):
    return dict(op='shop',trait=trait,single=single,half=False,onBuy=False)

# Uma única etapa condicional por local, seguida de duas instruções obrigatórias.
LOCAL = {
    'Manicômio de Arkham':heal(0,3),
    'Praça da Independência':shop('curiosity',True),
    'La Bella Luna':check('Observação',dict(op='money',n=3)),
    'Bar do Hibb':heal(0,3),
    'Delegacia de Polícia':check('Influência',dict(op='item',trait='common')),
    'Lanchonete da Velma':heal(3,0),
    'Caverna Negra':check('Conhecimento',dict(op='deck',name='feiticos')),
    'Armazém':shop('common',False),
    'Cemitério':check('Força',dict(op='money',n=3)),
    'Morro do Carrasco':check('Determinação',dict(op='item',trait='common')),
    'Hospital de Sta. Maria':heal(3,0),
    'A Vedra Botica de Magia':dict(op='look',name='feiticos',n=3,private=True,
        choice=dict(op='pay',cost='Dinheiro',n=3,then=[dict(op='takeShown',n=1)]),remainder='bottom'),
    'Sociedade Histórica':check('Influência',dict(op='item',trait='curiosity')),
    'Pensão da Ma':heal(3,0),
    'Igreja Sul':heal(0,3),
}

def encounter(number,spot):
    name,destination = WORSHIPPERS[number]
    return [LOCAL[spot],dict(op='spawnReserved',name=name,spot=destination,engaged=destination is None),
            dict(op='archive',number=number)]
