/* Tabela interna: os códigos nunca aparecem na tela, só os nomes. */
const MATERIAS = [
  ['Língua Portuguesa','G',[['LP','Língua Portuguesa']]],
  ['Raciocínio Lógico-Matemático','G',[['RLM','Raciocínio Lógico-Matemático']]],
  ['Noções de Administração Pública','G',[
    ['ADM1','CF/88: princípios fundamentais, direitos individuais, coletivos e sociais'],
    ['ADM2','Administração Pública: conceitos, princípios e regime jurídico'],
    ['ADM3','Organização administrativa: direta e indireta'],
    ['ADM4','Atos administrativos'],
    ['ADM5','Processo administrativo (Lei 9.784/1999)'],
    ['ADM6','Orçamento público: PPA, LDO e LOA'],
    ['ADM7','Transparência e acesso à informação (Lei 12.527/2011)'],
    ['ADM8','Ética e moral no serviço público'],
    ['ADM9','Improbidade administrativa (Lei 8.429/1992)'],
    ['ADM10','Inteligência Artificial, automação e produtividade no setor público'],
    ['ADM11','Proteção de dados (Lei 13.709/2018)']]],
  ['Legislação Ambiental Aplicada','E',[
    ['LA1','CF/88, art. 225 (Título VIII, Capítulo VI)'],
    ['LA2','LC 140/2011'],
    ['LA3','Lei 6.938/1981 – Política Nacional do Meio Ambiente'],
    ['LA4','Lei SC 14.675/2009, Títulos I e II'],
    ['LA5','Lei SC 17.354/2017 – Criação do IMA']]],
  ['Conservação da Biodiversidade','E',[
    ['BIO1','Conservação de habitats e espécies e manejo sustentável de fauna'],
    ['BIO2','Ecologia da paisagem, biomas e fitofisionomias'],
    ['BIO3','Evolução da fauna e flora; desenvolvimento econômico e biodiversidade']]],
  ['Manejo e Monitoramento Ambiental','E',[
    ['MAN1','Manejo florestal, desmatamento e corte seletivo'],
    ['MAN2','Recuperação de áreas degradadas'],
    ['MAN3','Aquecimento global e sequestro de carbono'],
    ['MAN4','Monitoramento, levantamentos e diagnósticos'],
    ['MAN5','Manejo integrado do fogo']]],
  ['Unidades de Conservação e Comunidades','E',[
    ['UC1','SNUC: instrumentos e categorias'],
    ['UC2','Conselho gestor, plano de manejo, zona de amortecimento e uso público'],
    ['PCT1','Povos e comunidades tradicionais']]],
  ['Cartografia e Atuação Profissional','E',[
    ['CAR1','Conceitos básicos, leitura de mapas, escalas e coordenadas'],
    ['ATU1','Conhecimentos pertinentes à área de atuação'],
    ['ATU2','Relações humanas no trabalho e ética profissional']]],
  ['Legislação do Cargo','E',[
    ['LEG1','Decreto 4.339/2002 – Política Nacional da Biodiversidade'],
    ['LEG2','Lei 13.123/2015 – Patrimônio genético e conhecimento tradicional'],
    ['LEG3','Lei 5.197/1967 – Proteção à fauna'],
    ['LEG4','Lei 12.651/2012 – Código Florestal'],
    ['LEG5','Lei 11.284/2006, Títulos I, II, III e V'],
    ['LEG6','Lei 9.985/2000 e Decreto 4.340/2002 – SNUC'],
    ['LEG7','Lei 9.605/1998 e Decreto 6.514/2008 – Crimes e infrações'],
    ['LEG8','Lei 9.795/1999 – Educação Ambiental'],
    ['LEG9','Lei SC 14.675/2009, Seção VI – Unidades de Conservação']]]
];
const ASSUNTOS = {};   // código -> {nome, materia, bloco, ordem}
MATERIAS.forEach(([materia,bloco,lista]) => lista.forEach(([cod,nome]) =>
  ASSUNTOS[cod] = {nome, materia, bloco, ordem:Object.keys(ASSUNTOS).length}));
const DATA_PROVA = '2027-02-14';
const BANCAS = ['FURB','FEPESE','FUNDATEC'];
