// =====================================================================
// descricoes.js — Os textos do botão ⓘ (o que é cada coisa da ficha).
//
// ESTUDO APLICADO: textos de ajuda ficam SEPARADOS do código da tela.
// A chave segue o padrão "tipo.id" (ex.: "attr.for", "pericia.hacking").
// Um template pode sobrescrever qualquer texto pelo campo `info`
// (ver templates.js) — assim "Destreza" pode ganhar sabor cyberpunk sem
// duplicar as outras descrições.
// =====================================================================

export const DESCRICOES = {
  // ---------------- Atributos ----------------
  'attr.for': 'Potência muscular. Usada em ataques corpo a corpo, para levantar, empurrar, agarrar e escalar. Base de Atletismo.',
  'attr.des': 'Agilidade, reflexos e equilíbrio. Usada em ataques à distância e com armas leves, na Iniciativa e para esquivar. Base de Acrobacia e Furtividade.',
  'attr.con': 'Saúde, fôlego e resistência física. Aumenta os Pontos de Vida e ajuda a resistir a venenos, doenças e cansaço.',
  'attr.int': 'Raciocínio, memória e conhecimento estudado. Usada para investigar, deduzir e lembrar o que se aprendeu em livros e estudo.',
  'attr.sab': 'Percepção, intuição e bom senso — a experiência prática de vida. Usada para notar detalhes, ler as intenções das pessoas e se virar no mundo.',
  'attr.car': 'Força de personalidade: oratória, presença e conversa. Usada para convencer, enganar, intimidar e se apresentar.',

  // ---------------- Números gerais ----------------
  'stat.pb': 'Bônus de Proficiência: soma-se a tudo em que o personagem é treinado. Cresce com o nível (+2 no 1º, +6 no 17º).',
  'stat.iniciativa': 'Define a ordem de ação no combate. Rola-se 1d20 + modificador de Destreza.',
  'stat.passiva': 'Percepção passiva: o quanto o personagem nota sem estar procurando ativamente. 10 + valor de Percepção. O mestre usa para ver se você percebe uma emboscada ou detalhe escondido.',
  'secao.atributos': 'Os seis atributos definem o personagem. O número grande é o MODIFICADOR, que vai nas rolagens; o número pequeno é o valor (10 = mediano, 18+ = excepcional). Toque em “Rolar” para um teste: 1d20 + modificador.',
  'secao.salvaguardas': 'Testes de Resistência: rolagens para RESISTIR a algo (veneno, magia, explosão, medo). Marque ● nos atributos em que sua classe/papel dá proficiência — some o Bônus de Proficiência.',
  'secao.pericias': 'Perícias são talentos específicos ligados a um atributo. Toque no círculo para mudar o treino: ○ sem treino (só o atributo) → ● Treinada (+ Bônus de Proficiência) → ★ Especialista (+ o dobro do bônus; só algumas classes, como Ladino e Bardo, ganham isso).',

  // ---------------- Identidade ----------------
  'campo.nome': 'Como o personagem é chamado.',
  'campo.nivel': 'Nível de experiência (1 a 20). Aumenta o Bônus de Proficiência e os poderes do personagem.',
  'campo.xp': 'Pontos de experiência acumulados. Opcional — muitas mesas sobem de nível por marco da história.',
  'campo.jogador': 'Nome de quem joga com este personagem.',
  'campo.classe': 'A vocação do personagem: Guerreiro, Mago, Ladino, Clérigo… Define habilidades e de onde vêm os poderes.',
  'campo.raca': 'O povo de origem: Humano, Elfo, Anão, Halfling… Dá traços como visão no escuro ou resistências.',
  'campo.antecedente': 'O que o personagem fazia antes da aventura: Soldado, Acólito, Criminoso… Dá perícias e ganchos de história.',
  'campo.alinhamento': 'Bússola moral: Leal/Neutro/Caótico e Bom/Neutro/Mau. Ex.: Caótico e Bom. Serve de guia de interpretação, não de prisão.',
  'campo.ocupacao': 'O emprego ou papel do personagem na investigação: detetive, repórter, policial, médico-legista, radialista…',
  'campo.cidade': 'Onde o personagem mora e trabalha. Ajuda o mestre a saber que lugares e pessoas ele conhece.',
  'campo.credencial': 'Documento que abre portas: distintivo, crachá de imprensa, carteira de detetive particular. Deixe em branco se não tiver — isso também conta história.',
  'campo.veiculo': 'Como o personagem se locomove: carro, moto, bicicleta, ônibus. Útil em perseguições.',
  'campo.papel': 'O que o personagem faz na rua: netrunner (hacker da rede neural), mercenário, médico de rua, nômade, jornalista…',
  'campo.origem': 'De onde veio: uma gangue, uma corporação, os subúrbios, a estrada. Define aliados e inimigos.',
  'campo.handle': 'O apelido usado na rede e nas ruas. Ninguém usa nome verdadeiro.',
  'campo.contato': 'O fixer: o intermediário que arruma trabalhos, equipamentos e informações — por um preço.',

  // ---------------- Combate e recursos ----------------
  'campo.ca': 'Classe de Armadura: o número que o inimigo precisa alcançar na rolagem para acertar você. Base 10 + Destreza, mais armadura e escudo.',
  'campo.deslocamento': 'Quanto o personagem anda em um turno (geralmente 9 m).',
  'campo.dadoVida': 'O dado usado para recuperar Pontos de Vida em um descanso curto e para ganhar PV ao subir de nível. Ex.: 1d8.',
  'recurso.pv': 'Pontos de Vida: a resistência ao dano. Em 0, o personagem cai inconsciente. Use − e + para ajustar durante o combate.',
  'recurso.pvTemp': 'PV temporários: uma “camada extra” que absorve dano primeiro e não se soma aos PV normais. Somem no descanso.',
  'recurso.estresse': 'Pressão acumulada de casos pesados (prazos, ameaças, noites sem dormir). Toque nas caixinhas para marcar. Ao lotar: teste de Sabedoria CD 12; se falhar, o personagem ganha um Trauma.',
  'recurso.sanidade': 'Saúde mental diante do horror e da violência. Cai ao presenciar cenas perturbadoras ou o sobrenatural. Em 0, o personagem entra em colapso (fuga, desmaio ou crise) — o mestre narra.',
  'recurso.grana': 'Dinheiro em espécie, em dólares dos anos 80.',
  'recurso.creditos': 'A moeda digital do futuro. Compra implantes, programas, armas e favores.',

  // ---------------- Módulo cyberpunk ----------------
  'extra.vicio': 'Nível de dependência do cromo (0 a 5). Quanto maior, mais difícil resistir à abstinência. Sobe quando o personagem abusa de implantes ou estimulantes.',
  'extra.interface': 'A qualidade da conexão cérebro-rede do netrunner (0 a 10). Define quantos programas o deck carrega.',
  'extra.integridade': 'O “PV da mente” enquanto está conectado. Programas inimigos (ICE) causam dano aqui. Em 0, o netrunner é desconectado à força — com sequelas.',
  'extra.profundidade': 'Em que camada da rede o netrunner está. Quanto mais fundo, mais valiosa a informação e mais forte o ICE.',
  'secao.cyber': 'O preço do futuro: implantes custam Humanidade, o corpo vicia em cromo e a rede neural cobra da mente. Os números abaixo são calculados a partir dos campos e das tabelas.',

  'stat.vida': 'Pontos de Vida: a resistência ao dano. Digite um número e toque em Dano ou Cura — o dano gasta primeiro os PV temporários. Em 0, o personagem cai.',
  'campo.estilo': 'Como o personagem prefere lutar. Marcial: armas e força. Mágico: magias de ataque. Híbrido: os dois. Define o tipo padrão dos ataques novos e qual aparece primeiro.',
  'secao.grimorio': 'Seu livro de magias em cards. Escolha o atributo de conjuração (Mago: INT; Clérigo, Druida, Patrulheiro: SAB; Bardo, Bruxo, Feiticeiro, Paladino: CAR) e a CD e o ataque mágico são calculados sozinhos.',
  'secao.anotacoes': 'Textos livres do personagem, organizados em abas.',

  // ---------------- Tabelas ----------------
  'tabela.ataques': 'Armas (⚔ físico) e magias de ataque (✦ mágico). Acerto = o que somar ao d20; Dano = o que rolar ao acertar (ex.: 1d8+3 cortante). Em ataques mágicos, deixe o Acerto vazio para usar o ataque mágico calculado no Grimório.',
  'tabela.inventario': 'O que o personagem carrega.',
  'tabela.pistas': 'Anote cada pista, onde foi achada e o que você acha que ela significa. Ligar as pistas é o coração do jogo de investigação.',
  'tabela.implantes': 'Cada implante dá um poder e custa Humanidade. A soma dos custos é descontada de 100 no painel “Cromo & Rede Neural”.',
  'tabela.programas': 'Os programas carregados no deck do netrunner. O limite é 2 + Interface Neural.',

  // ---------------- Textos ----------------
  'texto.magias': 'Anotações livres do grimório: regras da sua classe, lembretes, componentes.',
  'texto.tracos': 'Habilidades de classe, de raça e talentos. Ex.: “Ataque Furtivo 1d6”, “Visão no Escuro 18 m”.',
  'texto.personalidade': 'Quem o personagem é por dentro: traços de personalidade, ideais (no que acredita), vínculos (o que ama) e defeitos (o que o atrapalha).',
  'texto.historia': 'De onde o personagem veio e o que o trouxe até aqui.',
  'texto.traumas': 'Marcas deixadas pelos casos: medos, manias, pesadelos. Ganhos quando o Estresse lota.',
  'texto.caso': 'Seu caderno do caso atual: suspeitos, horários, endereços, teorias.',
  'texto.vicioDescricao': 'Do que exatamente o personagem depende (um implante, um estimulante, a própria rede) e como a falta aparece: tremores, paranoia, raiva…',
};

// ---------------- Perícias ----------------
const PERICIAS = {
  acrobacia: 'Equilíbrio, saltos, cambalhotas e escapar de agarrões.',
  arcanismo: 'Conhecimento sobre magia, itens mágicos, símbolos e planos de existência.',
  atletismo: 'Escalar, nadar, saltar longe e vencer disputas de força física.',
  atuacao: 'Encantar uma plateia com música, dança, teatro ou história contada.',
  enganacao: 'Mentir de forma convincente, disfarçar intenções e blefar.',
  furtividade: 'Mover-se sem ser visto ou ouvido; esconder-se.',
  historia: 'Lembrar fatos históricos, reinos antigos, guerras e lendas.',
  intimidacao: 'Influenciar pelo medo: ameaças, postura hostil, violência implícita.',
  intuicao: 'Perceber se alguém mente e qual é a verdadeira intenção das pessoas.',
  investigacao: 'Procurar pistas e deduzir conclusões a partir delas.',
  lidarAnimais: 'Acalmar, treinar ou conduzir animais e montarias.',
  medicina: 'Estabilizar quem está morrendo e diagnosticar doenças.',
  natureza: 'Conhecimento sobre terreno, plantas, animais e clima.',
  percepcao: 'Notar algo com os sentidos: ouvir passos, ver um vulto, sentir um cheiro estranho.',
  persuasao: 'Convencer com argumentos, diplomacia e boa conversa.',
  prestidigitacao: 'Truques de mão: bater carteiras, esconder objetos, mexer em fechaduras simples.',
  religiao: 'Conhecimento sobre deuses, cultos, rituais e criaturas sagradas ou profanas.',
  sobrevivencia: 'Rastrear, caçar, se orientar e prever o tempo na natureza.',
  // Anos 80
  briga: 'Luta desarmada e sujeira de bar: socos, chaves, garrafada.',
  arrombamento: 'Abrir fechaduras, cofres, janelas e carros sem a chave.',
  direcao: 'Dirigir sob pressão: perseguições, fugas, manobras arriscadas.',
  pontaria: 'Atirar com precisão com revólveres, pistolas e espingardas.',
  arquivos: 'Achar informação em bibliotecas, cartórios, hemerotecas e rolos de microfilme.',
  burocracia: 'Conseguir mandados, liberar documentos, conhecer as leis e as brechas.',
  forense: 'Analisar cenas de crime: digitais, sangue, balística, autópsias.',
  eletronica: 'Grampear telefones, operar rádios, consertar aparelhos, mexer em gravadores.',
  ocultismo: 'Conhecimento sobre seitas, rituais, lendas urbanas e o sobrenatural.',
  primeirosSocorros: 'Estancar sangramentos e manter alguém vivo até a ajuda chegar.',
  vigilancia: 'Campana e seguir alguém sem ser notado; observar por horas sem perder detalhes.',
  interrogatorio: 'Arrancar informação de suspeitos e testemunhas, do “policial bonzinho” ao “policial mau”.',
  contatos: 'Conhecer quem sabe das coisas nas ruas: informantes, porteiros, taxistas.',
  // Cyberpunk
  pilotagem: 'Conduzir veículos, motos e drones, incluindo pilotagem remota.',
  armasInteligentes: 'Usar armas com mira assistida e munição guiada conectadas a implantes.',
  hacking: 'Invadir sistemas, quebrar ICE e manipular a rede — a perícia principal do netrunner.',
  tecnologia: 'Consertar, modificar e entender máquinas, armas e eletrônicos.',
  cibermedicina: 'Instalar, remover e consertar implantes; tratar ferimentos em corpos com cromo.',
  corporacoes: 'Saber como as megacorporações funcionam: quem manda, o que escondem, como entrar.',
  sobrevivenciaUrbana: 'Se virar na cidade: achar abrigo, comida, rotas seguras e evitar territórios de gangue.',
  labiaDeRua: 'Negociar no mercado negro, conseguir informações e favores nas ruas.',
};
for (const [id, texto] of Object.entries(PERICIAS)) DESCRICOES[`pericia.${id}`] = texto;

/** Busca o texto de ajuda: primeiro no template, depois no dicionário geral. */
export function descricao(tpl, chave) {
  return tpl?.info?.[chave] ?? DESCRICOES[chave] ?? '';
}
