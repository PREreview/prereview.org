import { NodeFileSystem } from '@effect/platform-node'
import { Effect, FileSystem, pipe, Schema } from 'effect'
import {
  AdvancePreprintId,
  AfricarxivOsfPreprintId,
  AuthoreaPreprintId,
  BiorxivPreprintId,
  ChemrxivPreprintId,
  CurvenotePreprintId,
  EartharxivPreprintId,
  EcoevorxivPreprintId,
  EdarxivPreprintId,
  EngrxivPreprintId,
  JmirPreprintId,
  LifecycleJournalPreprintId,
  MedrxivPreprintId,
  MetaarxivPreprintId,
  NeurolibrePreprintId,
  OsfPreprintsPreprintId,
  Preprint,
  PreprintsorgPreprintId,
  PsyarxivPreprintId,
  ResearchSquarePreprintId,
  ScieloPreprintId,
  ScienceOpenPreprintId,
  SocarxivPreprintId,
  SsrnPreprintId,
  TechrxivPreprintId,
  UmsidaPreprintId,
  VerixivPreprintId,
  WithdrawnPreprint,
} from '../../../../src/Domain/Preprints/index.ts'
import { Crossref } from '../../../../src/ExternalApis/index.ts'
import { LanguageDetection } from '../../../../src/ExternalInteractions/index.ts'
import { workToPreprint } from '../../../../src/ExternalInteractions/PreprintData/Crossref/Preprint.ts'
import { rawHtml } from '../../../../src/html.ts'
import { Doi } from '../../../../src/types/Doi.ts'
import { Name } from '../../../../src/types/Name.ts'
import { OrcidId } from '../../../../src/types/OrcidId.ts'
import { expect, it } from '../../../vitest.ts'

it.effect.each([
  {
    response: 'ssrn.json',
    expected: Preprint({
      authors: [
        { name: Name('Kazuaki Nagasaka'), orcid: undefined },
        { name: Name('Yuto Ogawa'), orcid: undefined },
        { name: Name('Daisuke Ishii'), orcid: undefined },
        { name: Name('Ayane Nagao'), orcid: undefined },
        { name: Name('Hitomi Ikarashi'), orcid: undefined },
        { name: Name('Naofumi Otsuru'), orcid: undefined },
        { name: Name('Hideaki Onishi'), orcid: undefined },
      ],
      id: new SsrnPreprintId({ value: Doi('10.2139/ssrn.5186959') }),
      posted: 2025,
      title: {
        language: 'en',
        text: rawHtml(
          'Enhanced Flavoprotein Autofluorescence Imaging in Rats Using a Combination of Thin Skull Window and Skull-Clearing Reagents',
        ),
      },
      url: new URL('https://www.ssrn.com/abstract=5186959'),
    }),
  },
  {
    response: 'ssrn-encoded-html.json',
    expected: Preprint({
      authors: [{ name: Name('Manish Kumar'), orcid: OrcidId('0000-0002-6021-7063') }],
      id: new SsrnPreprintId({ value: Doi('10.2139/ssrn.6518178') }),
      posted: 2026,
      title: {
        language: 'en',
        text: rawHtml(
          'Precision Oncology: Targeting Genomic Alterations and Cancer Signaling with Integrative Multi-Omics, Deep Learning and\u00a0Network Biology in Medical Oncology',
        ),
      },
      abstract: {
        language: 'en',
        text: rawHtml(
          '<p>Cancer is a complex genetic disease involving uncontrolled cell growth and proliferation and\u00a0necessitates effective targeting of dysregulated cellular pathways underlying cancer progression. Multiple genetic and epigenetic alterations characterize tumor progression and define hallmarks of cancer. It may result in dysregulation of growth factors, regulatory proteins, cell adhesion molecules, and molecules of immune system driven by alterations in the expression profile of tumor suppressor genes and oncogenes that may vary among different cancer types. Importantly, patients with the same cancer type respond differently to available cancer treatments, likely due to tumor-specific DNA, RNA, and proteins, indicating the need for patient-specific treatment options. Precision oncology has evolved as a form of cancer therapy that is focused on genetic and molecular profiling of tumors to identify specific molecular alterations involved in carcinogenesis for tailored individualized cancer treatment. Advances in high-throughput technologies, that include next-generation sequencing, have enabled gene expression profiling, providing detailed molecular characterization of various tumors. Moreover, the application of multiomic technologies, including genomics, proteomics, metabolomics, and single-cell multiomics, constitutes a novel approach for the identification and quantification of a comprehensive set of biological molecules to study how they translate into cellular functions and tissue pathologies. Integration and analysis of various multiomic sequencing data are crucial in this regard, as they can reveal critical molecular changes, such as cancer-driving mutations, post-translational modifications, gene fusions, amplifications, and alterations in signaling networks within tumors. Furthermore, the role of computational techniques such as artificial intelligence and deep learning, in analyzing complex data and identifying patterns of disease development for better outcomes is now well established in precision medicine. Additionally, AI-powered multi-omics and network biology have been harnessed to integrate and analyze biological data through networks, which may prove crucial in solving key problems facing precision oncology. This article aims to briefly explain the foundations and frontiers of precision oncology in the context of cutting-edge developments in tools and techniques associated with it and try to assess its scope and importance in achieving the intended goals over time.</p>',
        ),
      },
      url: new URL('https://www.ssrn.com/abstract=6518178'),
    }),
  },
  {
    response: 'neurolibre.json',
    expected: Preprint({
      authors: [
        { name: Name('Evelyn McLean'), orcid: undefined },
        { name: Name('Jane Abdo'), orcid: undefined },
        { name: Name('Nadia Blostein'), orcid: OrcidId('0000-0002-1864-1899') },
        { name: Name('Nikola Stikov'), orcid: OrcidId('0000-0002-8480-5230') },
      ],
      id: new NeurolibrePreprintId({ value: Doi('10.55458/neurolibre.00031') }),
      posted: Temporal.PlainDate.from({ year: 2024, month: 12, day: 15 }),
      title: {
        language: 'en',
        text: rawHtml('Little Science, Big Science, and Beyond: How Amateurs Shape the Scientific Landscape'),
      },
      url: new URL('https://neurolibre.org/papers/10.55458/neurolibre.00031'),
    }),
  },
  {
    response: 'biorxiv.json',
    expected: Preprint({
      authors: [
        { name: Name('Sydney L Miles'), orcid: OrcidId('0000-0003-2291-4105') },
        { name: Name('Dilys Santillo'), orcid: OrcidId('0009-0004-3966-4952') },
        { name: Name('Vincenzo Torraca'), orcid: OrcidId('0000-0001-7340-0249') },
        { name: Name('Ana Teresa López Jiménez'), orcid: OrcidId('0000-0002-0289-738X') },
        { name: Name('Claire Jenkins'), orcid: OrcidId('0000-0001-8600-9169') },
        { name: Name('Stephen Baker'), orcid: OrcidId('0000-0003-1308-5755') },
        { name: Name('Kate S Baker'), orcid: OrcidId('0000-0001-5850-1949') },
        { name: Name('Vanessa Sancho-Shimizu'), orcid: OrcidId('0000-0002-3519-0727') },
        { name: Name('Kathryn E Holt'), orcid: OrcidId('0000-0003-3949-2471') },
        { name: Name('Serge Mostowy'), orcid: OrcidId('0000-0002-7286-6503') },
      ],
      id: new BiorxivPreprintId({ value: Doi('10.1101/2025.02.05.636615') }),
      posted: Temporal.PlainDate.from({ year: 2025, month: 2, day: 5 }),
      title: {
        language: 'en',
        text: rawHtml(
          'Enhanced virulence and stress tolerance are signatures of epidemiologically successful<i>Shigella sonnei</i>',
        ),
      },
      abstract: {
        language: 'en',
        text: rawHtml(
          '<p>Shigellosis is a leading cause of diarrhoeal deaths worldwide, with<i>Shigella sonnei</i>increasingly implicated as a dominant agent.<i>S. sonnei</i>is divided into five monophyletic lineages all sharing a single O-antigen, yet most contemporary infections are caused by just a few clonal sub-lineages within globally dominant Lineage 3 that are quite distinct from the widely used Lineage 2 laboratory strain 53G. Factors underlying the success of these globally dominant lineages remain poorly understood in part due to a lack of complete genome sequences and available animal models. Here, we utilise a novel reference collection of representative Lineage 1, 2 and 3 isolates with complete genome sequences, and find that epidemiologically successful<i>S. sonnei</i>harbour fewer genes encoding putative immunogenic components whilst key virulence-associated regions (such as the type three secretion system and O-antigen) remain highly conserved. Using a zebrafish infection model, we discover that Lineage 3 isolates are most virulent, driven by significantly increased dissemination and a greater neutrophil response. We show that Lineage 3 isolates have increased tolerance to complement-mediated killing and acidic conditions alongside upregulated expression of group four capsule synthesis genes. Consistent with these observations, infection of primary human neutrophils revealed that Lineage 3 isolates are more tolerant of phagosomal killing. Together, our findings link the epidemiological success of<i>S. sonnei</i>to heightened virulence and stress tolerance and highlight zebrafish as a valuable platform to illuminate factors underlying establishment of<i>Shigella</i>epidemiological success.</p>',
        ),
      },
      url: new URL('https://biorxiv.org/lookup/doi/10.1101/2025.02.05.636615'),
    }),
  },
  {
    response: 'medrxiv.json',
    expected: Preprint({
      authors: [
        { name: Name('Giovanni Deiana'), orcid: undefined },
        { name: Name('Jun He'), orcid: undefined },
        { name: Name('Brenda Cabrera-Mendoza'), orcid: undefined },
        { name: Name('Roberto Ciccocioppo'), orcid: undefined },
        { name: Name('Valerio Napolioni'), orcid: undefined },
        { name: Name('Renato Polimanti'), orcid: OrcidId('0000-0003-0745-6046') },
      ],
      id: new MedrxivPreprintId({ value: Doi('10.1101/2024.05.27.24307989') }),
      posted: Temporal.PlainDate.from({ year: 2024, month: 5, day: 28 }),
      title: {
        language: 'en',
        text: rawHtml('Brain-wide pleiotropy investigation of alcohol drinking and tobacco smoking behaviors'),
      },
      abstract: {
        language: 'en',
        text: rawHtml(
          '<p>To investigate the pleiotropic mechanisms linking brain structure and function to alcohol drinking and tobacco smoking, we integrated genome-wide data generated by the GWAS and Sequencing Consortium of Alcohol and Nicotine use (GSCAN; up to 805,431 participants) with information related to 3,935 brain imaging-derived phenotypes (IDPs) available from UK Biobank (N=33,224). We observed global genetic correlation of smoking behaviors with white matter hyperintensities, the morphology of the superior longitudinal fasciculus, and the mean thickness of pole-occipital. With respect to the latter brain IDP, we identified a local genetic correlation with age at which the individual began smoking regularly (hg38 chr2:35,895,678-36,640,246: rho=1, p=1.01×10<sup>−5</sup>). This region has been previously associated with smoking initiation, educational attainment, chronotype, and cortical thickness. Our genetically informed causal inference analysis using both latent causal variable approach and Mendelian randomization linked the activity of prefrontal and premotor cortex and that of superior and inferior precentral sulci, and cingulate sulci to the number of alcoholic drinks per week (genetic causality proportion, gcp=0.38, p=8.9×10<sup>−4</sup>, rho=-0.18±0.07; inverse variance weighting, IVW beta=-0.04, 95%CI=-0.07 – −0.01). This relationship could be related to the role of these brain regions in the modulation of reward-seeking motivation and the processing of social cues. Overall, our brain-wide investigation highlighted that different pleiotropic mechanisms likely contribute to the relationship of brain structure and function with alcohol drinking and tobacco smoking, suggesting decision-making activities and chemosensory processing as modulators of propensity towards alcohol and tobacco consumption.</p>',
        ),
      },
      url: new URL('https://medrxiv.org/lookup/doi/10.1101/2024.05.27.24307989'),
    }),
  },
  {
    response: 'scielo-preprints-english.json',
    expected: Preprint({
      authors: [
        { name: Name('Vinicius Rofatto'), orcid: OrcidId('0000-0003-1453-7530') },
        { name: Name('Ivandro Klein'), orcid: OrcidId('0000-0003-4296-592X') },
        { name: Name('Marcelo Tomio Matsuoka'), orcid: undefined },
        { name: Name('Paulo de Oliveira Camargo'), orcid: OrcidId('0000-0003-0892-9175') },
        { name: Name('Mauricio Roberto Veronez'), orcid: undefined },
        { name: Name('Luiz Gonzaga Jr'), orcid: OrcidId('0000-0002-7661-2447') },
        { name: Name('Lincon Rodrigues Silva'), orcid: OrcidId('0009-0000-5951-4434') },
      ],
      id: new ScieloPreprintId({ value: Doi('10.1590/scielopreprints.11415') }),
      posted: Temporal.PlainDate.from({ year: 2025, month: 3, day: 10 }),
      title: {
        language: 'en',
        text: rawHtml(
          'SeqCup-Free: Sequential and Combinatorial Geometry-Free Identification of Unstable Points for Geodetic Deformation Monitoring',
        ),
      },
      abstract: {
        language: 'en',
        text: rawHtml(
          '<p>Congruence analysis is widely used to monitor structural stability through statistical analysis of differences in estimated coordinates of geodetic network points across observation epochs. Traditional methods for the identification of unstable points rely on either iterative hypothesis tests or combinatorial procedures, each with inherent limitations. To overcome these, we propose the Sequential and Combinatorial Geometry-Free Unstable Point Identification (SeqCup-Free) method, which integrates combinatorial analysis and likelihood ratio tests within a sequential framework. Unlike conventional approaches, SeqCup-Free uses observation differences instead of estimated coordinates, which removes the need for geodetic network datum definition and maintains the statistical power of hypothesis tests. Additionally, we introduce a modified version, SeqCup-Mod, which extends the method to non-nested hypothesis tests and achieves high success rates. A critical aspect of our approach is the definition of the maximum number of points considered unstable, which avoids statistical overlap while allowing the system to detect the maximum possible displacements. Results from simulations and real geodetic network data show that SeqCup-Free provides consistent and, in some cases, superior performance compared to classical and recent methods in deformation monitoring.</p>',
        ),
      },
      url: new URL('https://preprints.scielo.org/index.php/scielo/preprint/view/11415/version/12033'),
    }),
  },
  {
    response: 'scielo-preprints-portuguese.json',
    expected: Preprint({
      authors: [
        { name: Name('Elodia Honse Lebourg'), orcid: undefined },
        { name: Name('Rosa Maria Da Exaltação Coutrim'), orcid: OrcidId('0000-0002-9510-1263') },
      ],
      id: new ScieloPreprintId({ value: Doi('10.1590/scielopreprints.11538') }),
      posted: Temporal.PlainDate.from({ year: 2025, month: 4, day: 11 }),
      title: {
        language: 'pt',
        text: rawHtml(
          'Experiências de socialização de jovens atingidos pelo rompimento da Barragem de Fundão (Mariana, Minas Gerais, Brasil)',
        ),
      },
      abstract: {
        language: 'pt',
        text: rawHtml(
          '<p>No dia 5 de novembro de 2015, o rompimento da Barragem de Fundão, operada pela Samarco Mineração e por suas controladoras, Vale e BHP, em Mariana-MG, representou o início de um desastre sem precedentes na história brasileira. Neste artigo, analisamos como foram afetados os processos de socialização de jovens dos subdistritos de Bento Rodrigues, Paracatu de Baixo e Camargos matriculados no Ensino Médio em escolas de Mariana-MG e Ouro Preto-MG. Teoricamente, o estudo se referenciou na Sociologia da Educação, na Sociologia das Juventudes e na Sociologia dos Desastres. A pesquisa foi realizada por meio de análise bibliográfica, documental e trabalho de campo, a partir de 12 entrevistas interpretadas com perfis de configuração. Constatou-se que os laços de amizade que os entrevistados mantinham nos territórios de origem foram fragilizados. Após a chegada à juventude e o ingresso no Ensino Médio, criaram novos vínculos, acessaram mais as redes sociais digitais, começaram a projetar seus futuros e suas famílias continuaram sendo uma base importante. A pandemia de COVID-19 desorganizou seus laços de sociabilidade, aumentou as interações digitais e piorou sua condição mental. Eles tiveram de conviver com preconceito e estigmatização. Para se preservarem, muitos se isolavam e não contavam que eram pessoas atingidas. Os resultados da pesquisa demonstraram que as experiências socializadoras desses jovens estavam ocorrendo em um contexto complexo e traumático que impactava negativamente suas formas de ser e estar no mundo.</p>',
        ),
      },
      url: new URL('https://preprints.scielo.org/index.php/scielo/preprint/view/11538/version/12162'),
    }),
  },
  {
    response: 'scielo-preprints-spanish.json',
    expected: Preprint({
      authors: [
        { name: Name('Luis Alejandro Andrade Dorado'), orcid: OrcidId('0000-0002-2731-6908') },
        { name: Name('Jesús Antonio Castillo Franco'), orcid: undefined },
      ],
      id: new ScieloPreprintId({ value: Doi('10.1590/scielopreprints.11386') }),
      posted: Temporal.PlainDate.from({ year: 2025, month: 3, day: 18 }),
      title: {
        language: 'es',
        text: rawHtml(
          'Respuesta del cultivo de maíz (zea mays) a la aplicación de abono orgánico en la vereda Meneses, municipio de Buesaco, Nariño, Colombia',
        ),
      },
      abstract: {
        language: 'es',
        text: rawHtml(
          '<p>Esta investigación se realizó en el municipio de Buesaco- Nariño, tiene como objetivo comparar el rendimiento del cultivo de maíz (Zea maíz) en un área total de 448m2 con 480 plántulas, con dos dosis con el propósito de tener un rango mínimo y uno máximo como referencia. Consta de cuatro Tratamientos y cuatro repeticiones, el primero Tratamiento es el testigo, el segundo la tierra de montaña, el tercero el abono orgánico, y el cuarto el abono químico, en un cultivo dividido en cuatro repeticiones. Midiendo también variables como la altura, el diámetro y el área foliar de la planta. Obteniendo como resultados generales que las variables no presentan diferencias significativas, no obstante al ser una investigación semi-experimental, los datos obtenidos solo pueden ser tomados como una aproximación para entender el comportamiento de este cultivo para esta zona de la región.</p>',
        ),
      },
      url: new URL('https://preprints.scielo.org/index.php/scielo/preprint/view/11386/version/12000'),
    }),
  },
  {
    response: 'scielo-preprints-title-bold.json',
    expected: Preprint({
      authors: [
        { name: Name('Andressa Marques da Silva'), orcid: OrcidId('0000-0002-2762-0723') },
        { name: Name('Alex Branco Fraga'), orcid: OrcidId('0000-0002-6881-1446') },
      ],
      id: new ScieloPreprintId({ value: Doi('10.1590/scielopreprints.17527') }),
      posted: Temporal.PlainDate.from({ year: 2026, month: 8, day: 24 }),
      title: {
        text: rawHtml(
          'Educação Física na Matriz do Exame Nacional do Ensino Médio: Um saber à margem da avaliação na área de linguagens',
        ),
        language: 'pt',
      },
      abstract: {
        text: rawHtml(
          '<p>Este estudo analisa o posicionamento da Educação Física na matriz de referência do Exame Nacional do Ensino Médio (ENEM), considerando os documentos curriculares que respaldam a inclusão dos objetos de conhecimento da disciplina no exame. Para tanto, realizamos uma análise documental, tal como preconizada por Cellard, dos seguintes documentos: Parâmetros Curriculares Nacionais do Ensino Médio - Parte II (2000), Parâmetros Curriculares + (2002), Orientações Curriculares do Ensino Médio (2006) e a Matriz de Referência do ENEM (2009). A análise, ancorada na perspectiva discursiva foucaultiana e na noção de subalternidade epistêmica de Walter Mignolo, evidencia uma posição subalterna da disciplina na área de Linguagens, expressa na falta de consenso sobre sua função escolar, na dependência do conceito de “linguagem corporal” para justificar sua inclusão curricular e avaliativa, e no apagamento da Educação Física nos eixos cognitivos da Matriz do exame. O estudo defende a revisão da Matriz do ENEM como forma de fomentar o debate acadêmico sobre o lugar da Educação Física na formação integral dos estudantes e nas avaliações nacionais.</p>',
        ),
        language: 'pt',
      },
      url: new URL('https://preprints.scielo.org/index.php/scielo/preprint/view/17527/version/18410'),
    }),
  },
  {
    response: 'scielo-preprints-title-encoded-html.json',
    expected: Preprint({
      authors: [{ name: Name('Helder Ferreira do Vale'), orcid: OrcidId('0000-0002-4993-7932') }],
      id: new ScieloPreprintId({ value: Doi('10.1590/scielopreprints.15155') }),
      posted: Temporal.PlainDate.from({ year: 2026, month: 2, day: 20 }),
      title: {
        text: rawHtml(
          'Análise de Rede da “Confederação do Equador”: Origens do Federalismo no Brasil a partir de <i>O Typhis</i> de Frei Caneca',
        ),
        language: 'pt',
      },
      abstract: {
        text: rawHtml(
          '<p>Este artigo analisa a rede federalista que culminou na Confederação do Equador (1824) mediante Análise de Rede Social (ARS) aplicada à revista O Typhis Pernambucano, editada por Frei Caneca (1823-1824). O artigo reconstrói o movimento com métricas que revelam uma rede bipolar — comunidade federalista versus imperial — com alta coesão interna no bloco nordestino, mas baixa capacidade de construir pontes externas. A triangulação com publicações da época, O Spectador Brasileiro e Diário Fluminense, confirma que o colapso do núcleo federalista decorreu das vulnerabilidades estruturais da rede. A pesquisa consagra O Typhis como registro e infraestrutura da mobilização federalista, revelando a imprensa como um mecanismo de criação de redes de resistência e difusão de novas ideologias.</p>',
        ),
        language: 'pt',
      },
      url: new URL('https://preprints.scielo.org/index.php/scielo/preprint/view/15155/version/15914'),
    }),
  },
  {
    response: 'preprintsorg.json',
    expected: Preprint({
      authors: [
        { name: Name('Matthew T.J. Halma'), orcid: undefined },
        { name: Name('Cristof Plothe'), orcid: undefined },
        { name: Name('Theresa Lawrie'), orcid: undefined },
      ],
      id: new PreprintsorgPreprintId({ value: Doi('10.20944/preprints202303.0344.v1') }),
      posted: Temporal.PlainDate.from({ year: 2023, month: 3, day: 20 }),
      title: {
        language: 'en',
        text: rawHtml('Strategies for the Management of Spike Protein-Related Pathology'),
      },
      abstract: {
        language: 'en',
        text: rawHtml(
          '<p>In the wake of the Covid-19 crisis, a need has arisen to prevent and treat two related conditions, Covid vaccine injury and long Covid, both of which have a significant vascular component. Therefore, the management of these conditions require the development of strategies to prevent or dissolve blood clots and restore circulatory health. This review summarizes the evidence on strategies that can be applied to treat both long and vaccine injuries based on similar mechanisms of action.</p>',
        ),
      },
      url: new URL('https://www.preprints.org/manuscript/202303.0344/v1'),
    }),
  },
  {
    response: 'preprintsorg-title-encoded-html.json',
    expected: Preprint({
      authors: [{ name: Name('Tihomir Car'), orcid: undefined }],
      id: new PreprintsorgPreprintId({ value: Doi('10.20944/preprints202601.1190.v1') }),
      posted: Temporal.PlainDate.from({ year: 2026, month: 1, day: 15 }),
      title: {
        text: rawHtml(
          'Hyperbolic EM Symmetry and Metrological Closure of Vacuum Impedance with Links to Topological Response in Metals and Alloys',
        ),
        language: 'en',
      },
      abstract: {
        text: rawHtml(
          '<p>We develop a symmetry-based reconstruction of the vacuum impedance and the fine-structure constant. Hyperbolic geometry and discrete sectorization of the electromagnetic field plane are the only input assumptions. The construction identifies a unique integer-square hyperbolic selector that fixes the electric–magnetic partition without adjustable parameters. This yield the geometric part of the vacuum impedance when combined with the quantum scale <math><semantics><mrow><mi>h</mi><mi mathvariant="normal">/</mi><msup><mi>e</mi><mn>2</mn></msup></mrow><annotation encoding="application/x-tex">h/e^{2}</annotation></semantics></math>. The same discrete structure provides a normalization for the fine-structure constant through a universal sector angle <math><semantics><mrow><mi>π</mi><mi mathvariant="normal">/</mi><mn>24</mn></mrow><annotation encoding="application/x-tex">\\pi/24</annotation></semantics></math>, connecting topological quantization phenomena in metals and alloys, including Berry phases, Zak phases, and quantized Hall responses. The resulting framework places electromagnetic constants within a unified geometric–topological setting and suggests experimentally accessible consequences in systems with discrete rotational or modular symmetry.</p>',
        ),
        language: 'en',
      },
      url: new URL('https://www.preprints.org/manuscript/202601.1190/v1'),
    }),
  },
  {
    response: 'preprintsorg-title-encoded-html-paragraph.json',
    expected: Preprint({
      authors: [
        { name: Name('Pascal Stiefenhofer'), orcid: undefined },
        { name: Name('Jing Qian'), orcid: undefined },
      ],
      id: new PreprintsorgPreprintId({ value: Doi('10.20944/preprints202601.0801.v1') }),
      posted: Temporal.PlainDate.from({ year: 2026, month: 1, day: 13 }),
      title: {
        text: rawHtml(
          'A Hybrid Systems Framework for Electric Vehicle Adoption: Microfoundations, Networks, and Filippov Dynamics',
        ),
        language: 'en',
      },
      abstract: {
        text: rawHtml(
          '<p>Electric-vehicle (EV) diffusion exhibits nonlinear, path-dependent dynamics shaped by interacting economic, technological, and social constraints. This paper develops a unified hybrid-systems framework that captures these complexities by integrating microfounded household choice, capacity constrained firm behavior, local network spillovers, and multi-level policy intervention within a Filippov differential-inclusion structure. Households face heterogeneous preferences, liquidity limits, and network-mediated moral and informational influences; firms invest irreversibly under learning-by-doing and profitability thresholds; and national and local governments implement distinct financial and infrastructure policies subject to budget constraints. The resulting aggregate adoption dynamics feature endogenous switching, sliding modes at economic bottlenecks, network-amplified tipping, and hysteresis arising from irreversible investment. We establish conditions for the existence of Filippov solutions, derive network-dependent tipping thresholds, characterize sliding regimes at capacity and liquidity constraints, and show how network structure magnifies hysteresis and shapes the effectiveness of local versus national policy. Optimal-control analysis further demonstrates that national subsidies follow bang--bang patterns and that network-targeted local interventions minimize the fiscal cost of achieving regional tipping. The framework provides a complex-systems perspective on sustainable mobility transitions and clarifies why identical national policies can generate asynchronous regional outcomes. These results offer theoretical foundations for designing coordinated, cost-effective, and network-aware EV transition strategies.</p>',
        ),
        language: 'en',
      },
      url: new URL('https://www.preprints.org/manuscript/202601.0801/v1'),
    }),
  },
  {
    response: 'preprintsorg-title-containing-encoded-html.json',
    expected: Preprint({
      authors: [{ name: Name('Mariya Zhelyazkova'), orcid: OrcidId('0000-0001-7479-4139') }],
      id: new PreprintsorgPreprintId({ value: Doi('10.20944/preprints202601.1248.v1') }),
      posted: Temporal.PlainDate.from({ year: 2026, month: 1, day: 16 }),
      title: {
        text: rawHtml(
          'Capability of ISSR, SCoT and CEAP Markers for Genetic Diversity Assessment of Lavender (<i>Lavandula angustifolia Mill.</i>) Genotypes',
        ),
        language: 'en',
      },
      abstract: {
        text: rawHtml(
          "<p>Lavender has been cultivated in Bulgaria for over a century. The high essential oil content and quality of Bulgarian lavender varieties have established the country as a leading global producer. Studies into the crop's genetic diversity is essential for selecting varieties best suited to specific environmental conditions, maximising resilience and yield. Therefore, identifying appropriate genetic markers to monitor lavender diversity is a key prerequisite for developing effective crop selection strategies, particularly in response to the challenges posed by global climate change. In this study, we evaluate the versatility of markers for assessing genetic diversity of lavender genotypes. A total of 96, 97 and 96 bands were recorded using the 13 SCoT, 13 ISSR and 14 CEAP primers, respectively. All amplification programs used were successful in the studied genotypes. Additionally, were applied four informative primers of each marker systems for assessment of the within-field genetic variability in two lavender plantations from Bulgaria. This is the first report on the combined use and comparison of CEAP, SCoT and ISSR primers in lavender genotypes in Bulgaria.</p>",
        ),
        language: 'en',
      },
      url: new URL('https://www.preprints.org/manuscript/202601.1248/v1'),
    }),
  },
  {
    response: 'preprintsorg-title-containing-encoded-html-empty.json',
    expected: Preprint({
      authors: [
        { name: Name('Antonella Chesca'), orcid: undefined },
        { name: Name('Tim Sandle'), orcid: OrcidId('0000-0002-8304-8274') },
      ],
      id: new PreprintsorgPreprintId({ value: Doi('10.20944/preprints202202.0061.v4') }),
      posted: Temporal.PlainDate.from({ year: 2026, month: 1, day: 2 }),
      title: {
        text: rawHtml('Key Points in HIV Infection Pathology'),
        language: 'en',
      },
      abstract: {
        text: rawHtml(
          '<p>HIV infection is a nowadays pathology that affect persons from all of the world. Pathogenesis of the HIV-infection and cancer is a great problem, with a complexity directions in research. More important in HIV infection to patients, is also to take into consideration others things, such as prevention, diagnosis, monitoring, treatment, including control measures. This previously mentioned, should be supported by statistical studies that report on restricted or extended geographical areas, to the level of social class and age. In our written text we try to describe from our opinion, strategies in HIV, infection, status knowing as a social and as a healthcare problem.</p>',
        ),
        language: 'en',
      },
      url: new URL('https://www.preprints.org/manuscript/202202.0061/v4'),
    }),
  },
  {
    response: 'preprintsorg-title-containing-encoded-html-attribute.json',
    expected: Preprint({
      authors: [
        { name: Name('Izabela de Castro Santiago') },
        { name: Name('Janaina de Alcântara Lemos'), orcid: OrcidId('0000-0001-8458-0097') },
        { name: Name('Ivan Maulaz Silva') },
        { name: Name('Anna Eliza Maciel de Faria Mota Oliveira'), orcid: OrcidId('0000-0001-9337-4519') },
        { name: Name('Diego dos Santos Ferreira') },
      ],
      id: new PreprintsorgPreprintId({ value: Doi('10.20944/preprints202601.1676.v2') }),
      posted: Temporal.PlainDate.from({ year: 2026, month: 4, day: 8 }),
      title: {
        text: rawHtml(
          'Update on the Potential Use of Natural Triterpenes for the Treatment of Metabolic Dysfunction-Associated Steatotic Liver Disease (MASLD) and Metabolic Dysfunction-Associated Steatohepatitis (MASH)',
        ),
        language: 'en',
      },
      abstract: {
        text: rawHtml(
          '<p>Background/Objectives: Metabolic dysfunction–associated steatotic liver disease (MASLD) and its progressive inflammatory/fibrotic form, metabolic dysfunction–associated steatohepatitis (MASH), represent a growing global health burden. This progression is driven by complex mechanisms involving metabolic dysregulation, chronic inflammation, oxidative stress, and progressive fibrosis. To date, effective pharmacological therapies remain limited. Pentacyclic triterpenes have attracted increasing attention due to their broad biological activities and ability to modulate multiple molecular pathways implicated in chronic liver disease. This review aims to provide a mechanistic overview of the potential role of pentacyclic triterpenes in MASLD and MASH. Methods: A review of the literature was conducted using major scientific databases (PubMed, and Web of Science) to identify experimental studies investigating pentacyclic triterpenes in metabolic liver diseases. Selected studies were analyzed according to triterpene structural classification, reported bioactivities, molecular targets, and experimental evidence from in vitro and in vivo models of MASLD/MASH or related pathogenic processes. Results: Pentacyclic triterpenes, especially ursolic acid, oleanolic acid, and glycyrrhizin, exhibit hepatoprotective effects including regulation of lipid metabolism, attenuation of oxidative and endoplasmic reticulum stress, suppression of pro-inflammatory signaling, inhibition of inflammasome activation, and reduction of hepatic stellate cell activation and extracellular matrix deposition. These effects involve modulation of signaling pathways such as AMPK, NF-κB, NLRP3, TGF-β, FXR, and MAPK. Preclinical evidence demonstrates improvements in steatosis, inflammation, and fibrosis in experimental models. Conclusions: Pentacyclic triterpenes emerge as multitarget modulators of MASH pathophysiology. However, translation from preclinical evidence to well-designed clinical trials is necessary to validate their safety and efficacy in humans.</p>',
        ),
        language: 'en',
      },
      url: new URL('https://www.preprints.org/manuscript/202601.1676/v2'),
    }),
  },
  {
    response: 'preprintsorg-abstract-encoded-html.json',
    expected: Preprint({
      authors: [
        { name: Name('István Biró'), orcid: OrcidId('0009-0002-6013-1371') },
        { name: Name('Gábor Fazekas'), orcid: OrcidId('0000-0003-3612-8826') },
      ],
      id: new PreprintsorgPreprintId({ value: Doi('10.20944/preprints202505.1032.v1') }),
      posted: Temporal.PlainDate.from({ year: 2025, month: 5, day: 14 }),
      title: {
        text: rawHtml(
          'Integrated Specialized Health Model (ISHM): A Conceptual Policy Framework for Sustainable and Digitally Supported Healthcare Systems',
        ),
        language: 'en',
      },
      abstract: {
        text: rawHtml(
          '<p>Háttér: Ez a koncepcionális szakpolitikai dokumentum a kortárs egészségügyi rendszerek kulcsfontosságú strukturális kihívásaival foglalkozik – nevezetesen a széttöredezettséggel, a kapacitás egyensúlyhiánnyal és a technológiai alulkihasználtsággal. Több reform ellenére az egészségügyi rendszerek továbbra is hatékonytalanok és egyenlőtlenek, különösen a specializált szolgáltatásnyújtás terén. Célkitűzés: Bemutatjuk az Integrált Specializált Egészségügyi Modellt (ISHM), amely egy koncepcionális keretrendszer a specializált szolgáltatások stratégiai szervezésére egy integrált, digitálisan támogatott egészségügyi hálózaton belül. Módszerek: Az ISHM olyan nemzetközi modellekkel szemben helyezkedik el, mint a Betegközpontú Orvosi Otthon, az Elszámoltatható Ellátó Szervezetek és a skandináv regionális ellátórendszerek. Integrálja a digitális interoperabilitást, a mesterséges intelligenciát és a robotikát egy hálózatalapú, moduláris struktúrában. Eredmények: A modell előnyöket biztosít a klinikai minőség, az erőforrás-hatékonyság és a betegélmény terén. Javaslatot teszünk egy kísérleti megvalósítási útvonalra, amely magában foglalja a megosztott infrastruktúrát, a harmonizált protokollokat és az eredményalapú monitorozást. Az ISHM különösen alkalmas a strukturálisan széttöredezett vagy alulfinanszírozott rendszerekhez, mint például a közép- és kelet-európai rendszerekhez. Következtetések: Az ISHM egy skálázható és szakpolitikával összehangolt keretrendszert kínál a specializáció és az integráció, valamint a digitális innováció és a rendszerszintű ellenálló képesség összekapcsolására. Koncepcionális felépítése támogatja a további empirikus validációt és a szakpolitikai adaptációt.</p>',
        ),
        language: 'en',
      },
      url: new URL('https://www.preprints.org/manuscript/202505.1032/v1'),
    }),
  },
  {
    response: 'verixiv.json',
    expected: Preprint({
      authors: [
        { name: Name('Zachary Thomas Stavrou–Dowd'), orcid: OrcidId('0000-0002-0323-8896') },
        { name: Name('Clair Rose'), orcid: undefined },
        { name: Name('Álvaro Acosta-Serrano'), orcid: OrcidId('0000-0002-2576-7959') },
        { name: Name('Lee Rafuse Haines'), orcid: OrcidId('0000-0001-8821-6479') },
      ],
      id: new VerixivPreprintId({ value: Doi('10.12688/verixiv.54.1') }),
      posted: Temporal.PlainDate.from({ year: 2024, month: 8, day: 29 }),
      title: {
        language: 'en',
        text: rawHtml('Design and validation of a low-cost sugar-feeder for resource-poor insectaries'),
      },
      url: new URL('https://verixiv.org/articles/1-7/v1'),
    }),
  },
  {
    response: 'biorxiv-group-author.json',
    expected: Preprint({
      authors: [
        { name: Name('Gina M. Many'), orcid: OrcidId('0000-0003-4779-1690') },
        { name: Name('Tyler J Sagendorf'), orcid: OrcidId('0000-0003-1552-4870') },
        { name: Name('Hugh Mitchell'), orcid: undefined },
        { name: Name('James A Sanford'), orcid: OrcidId('0000-0001-7901-5579') },
        { name: Name('Samuel Cohen'), orcid: undefined },
        { name: Name('Ravi Misra'), orcid: undefined },
        { name: Name('Igor Estevao'), orcid: undefined },
        { name: Name('Ivo Díaz Ludovico'), orcid: undefined },
        { name: Name('David A Gaul'), orcid: OrcidId('0000-0002-9308-1895') },
        { name: Name('Malene E Lindholm'), orcid: OrcidId('0000-0002-5763-7833') },
        { name: Name('Mereena Ushakumary'), orcid: undefined },
        { name: Name('James Pino'), orcid: undefined },
        { name: Name('Nicholas Musi'), orcid: undefined },
        { name: Name('Jia Nie'), orcid: undefined },
        { name: Name('Facundo M Fernández'), orcid: OrcidId('0000-0002-0302-2534') },
        { name: Name('Eric A Ortlund'), orcid: OrcidId('0000-0001-8855-3029') },
        { name: Name('Karyn A. Esser'), orcid: OrcidId('0000-0002-5791-1441') },
        { name: Name('Sue C Bodine'), orcid: undefined },
        { name: Name('Simon Schenk'), orcid: undefined },
        { name: Name('Geremy Clair'), orcid: undefined },
        { name: Name('Joshua N Adkins'), orcid: OrcidId('0000-0003-0399-0700') },
        { name: Name('The MoTrPAC Study Group'), orcid: undefined },
      ],
      id: new BiorxivPreprintId({ value: Doi('10.1101/2025.04.10.647997') }),
      posted: Temporal.PlainDate.from({ year: 2025, month: 4, day: 16 }),
      title: {
        language: 'en',
        text: rawHtml(
          'Sexually distinct multi-omic responses to progressive endurance exercise training in the rat lung—Findings from MoTrPAC',
        ),
      },
      abstract: {
        language: 'en',
        text: rawHtml(
          '<p>Despite the lungs being essential for ventilation and aerobic exercise capacity, conventionally the lungs are not thought to adapt to exercise training. Endurance exercise is key to pulmonary rehabilitation programs, which also displays sex-specific differences in therapeutic efficacy. Given the molecular underpinnings of sex-specific lung adaptations to endurance exercise are uncharacterized, we used a multi-omics approach to study sex differences in the lungs of 6-month-old Fischer 344 rats in response to an 8 week progressive endurance treadmill training protocol. This was accomplished by reannotating publicly accessible data from the Molecular Transducers of Physical Activity Consortium (MoTrPAC) and integrating newly-analyzed acetylome data to assess multi-omic sex differences in sedentary and progressively trained states. Female rats displayed enrichment in immune-related features and pathways at the transcriptome and proteome level that were maintained with training. Conversely, in the male rat lung there was an overall decrease in immune pathways following 8 weeks of training. Sexually conserved responses to training included increased enrichment in transcriptomic pathways related to type I alveoli and proteomic pathways related to cilia, and decreased mitochondrial protein acetylation. In both sexes, features known to be enriched in lung diseases were attenuated with training. Together our findings provide novel insight into sex specific responses to endurance exercise training in the rat lung and may offer translational insight into sex-specific differences in lung disease pathogenesis and treatment.</p>',
        ),
      },
      url: new URL('https://biorxiv.org/lookup/doi/10.1101/2025.04.10.647997'),
    }),
  },
  {
    response: 'biorxiv-family-name-only.json',
    expected: Preprint({
      authors: [
        { name: Name('Neha'), orcid: OrcidId('0000-0002-5719-6572') },
        { name: Name('Parimal Das'), orcid: OrcidId('0000-0002-9857-4277') },
      ],
      id: new BiorxivPreprintId({ value: Doi('10.1101/2023.07.06.547934') }),
      posted: Temporal.PlainDate.from({ year: 2023, month: 7, day: 6 }),
      title: {
        language: 'en',
        text: rawHtml(
          'Exploring G-quadruplex structure in<i>PRCC-TFE3</i>fusion Oncogene: Plausible use as anti cancer therapy for translocation Renal cell carcinoma (tRCC)',
        ),
      },
      abstract: {
        language: 'en',
        text: rawHtml(
          '<p>The<i>TFE3</i>fusion gene, byproduct of Xp11.2 translocation, is the diagnostic marker for translocation renal cell carcinoma (tRCC). Absence of any clinically recognized therapy for tRCC, pressing a need to create novel and efficient therapeutic approaches. Previous studies shown that stabilization of the G-quadruplex structure in oncogenes suppresses their expression machinery. To combat the oncogenesis caused by fusion genes, our objective is to locate and stabilize the G-quadruplex structure within the<i>PRCC-TFE3</i>fusion gene. Using the Quadruplex- forming G Rich Sequences (QGRS) mapper and the Non-B DNA motif search tool (nBMST) online server, we found putative G-quadruplex forming sequences (PQS) in the<i>PRCC-TFE3</i>fusion gene. Circular dichroism demonstrating a parallel G-quadruplex in the targeted sequence. Fluorescence and UV-vis spectroscopy results suggest that pyridostatin binds to this newly discovered G-quadruplex. The PCR stop assay, as well as transcriptional or translational inhibition by PQS, revealed that stable G-quadruplex formation affects biological processes. Confocal microscopy of HEK293T cells transfected with the fusion transcript confirmed G- quadruplexes formation in cell. This investigation may shed light on G-quadruplex’s functions in fusion genes and may help in the development of therapies specifically targeted against fusion oncogenes, which would enhance the capability of current tRCC therapy approach.</p>',
        ),
      },
      url: new URL('https://biorxiv.org/lookup/doi/10.1101/2023.07.06.547934'),
    }),
  },
  {
    response: 'research-square.json',
    expected: Preprint({
      authors: [
        { name: Name('Shaun Treweek'), orcid: OrcidId('0000-0002-7239-7241') },
        { name: Name('Simon Bevan'), orcid: undefined },
        { name: Name('Peter Bower'), orcid: undefined },
        { name: Name('Matthias Briel'), orcid: undefined },
        { name: Name('Marion Campbell'), orcid: undefined },
        { name: Name('Jacquie Christie'), orcid: undefined },
        { name: Name('Clive Collett'), orcid: undefined },
        { name: Name('Seonaidh Cotton'), orcid: undefined },
        { name: Name('Declan Devane'), orcid: undefined },
        { name: Name('Adel El Feky'), orcid: undefined },
        { name: Name('Sandra Galvin'), orcid: undefined },
        { name: Name('Heidi Gardner'), orcid: undefined },
        { name: Name('Katie Gillies'), orcid: undefined },
        { name: Name('Kerenza Hood'), orcid: undefined },
        { name: Name('Jan Jansen'), orcid: undefined },
        { name: Name('Roberta Littleford'), orcid: undefined },
        { name: Name('Adwoa Parker'), orcid: undefined },
        { name: Name('Craig Ramsay'), orcid: undefined },
        { name: Name('Lynne Restrup'), orcid: undefined },
        { name: Name('Frank Sullivan'), orcid: undefined },
        { name: Name('David Torgerson'), orcid: undefined },
        { name: Name('Liz Tremain'), orcid: undefined },
        { name: Name('Erik von Elm'), orcid: undefined },
        { name: Name('Matthew Westmore'), orcid: undefined },
        { name: Name('Hywel Williams'), orcid: undefined },
        { name: Name('Paula R Williamson'), orcid: undefined },
        { name: Name('Mike Clarke'), orcid: undefined },
      ],
      id: new ResearchSquarePreprintId({ value: Doi('10.21203/rs.1.1/v2') }),
      posted: Temporal.PlainDate.from({ year: 2019, month: 10, day: 9 }),
      title: {
        language: 'en',
        text: rawHtml('Trial Forge Guidance 2: How to decide if a further Study Within A Trial (SWAT) is needed'),
      },
      abstract: {
        language: 'en',
        text: rawHtml(
          '<p>The evidence base available to trialists to support trial process decisions– e.g. how best to recruit and retain participants, how to collect data or how to share the results with participants – is thin. One way to fill gaps in evidence is to run Studies Within A Trial, or SWATs. These are self-contained research studies embedded within a host trial that aim to evaluate or explore alternative ways of delivering or organising a particular trial process. SWATs are increasingly being supported by funders and considered by trialists, especially in the UK and Ireland. At some point, increasing SWAT evidence will lead funders and trialists to ask : given the current body of evidence for a SWAT, do we need a further evaluation in a another host trial? A framework for answering such a question is needed to avoid SWATs themselves contributing to research waste. This paper presents criteria on when enough evidence is available for SWATs that use randomised allocation to compare different interventions.</p>',
        ),
      },
      url: new URL('https://www.researchsquare.com/article/rs-2/v2'),
    }),
  },
  {
    response: 'metaarxiv.json',
    expected: Preprint({
      authors: [
        { name: Name('Garret Christensen'), orcid: undefined },
        { name: Name('Edward Miguel'), orcid: undefined },
      ],
      id: new MetaarxivPreprintId({ value: Doi('10.31222/osf.io/9a3rw') }),
      posted: Temporal.PlainDate.from({ year: 2017, month: 3, day: 3 }),
      title: {
        language: 'en',
        text: rawHtml('Transparency, Reproducibility, and the Credibility of Economics Research'),
      },
      abstract: {
        language: 'en',
        text: rawHtml(
          '<p>There is growing interest in enhancing research transparency and reproducibility in economics and other scientific fields. We survey existing work on these topics within economics, and discuss the evidence suggesting that publication bias, inability to replicate, and specification searching remain widespread in the discipline. We next discuss recent progress in this area, including through improved research design, study registration and pre-analysis plans, disclosure standards, and open sharing of data and materials, drawing on experiences in both economics and other social sciences. We discuss areas where consensus is emerging on new practices, as well as approaches that remain controversial, and speculate about the most effective ways to make economics research more credible in the future.</p>',
        ),
      },
      url: new URL('https://osf.io/9a3rw'),
    }),
  },
  {
    response: 'socarxiv.json',
    expected: Preprint({
      authors: [{ name: Name('Paula Sequeiros'), orcid: OrcidId('0000-0003-2069-5631') }],
      id: new SocarxivPreprintId({ value: Doi('10.31235/osf.io/ny6h2') }),
      posted: Temporal.PlainDate.from({ year: 2022, month: 11, day: 26 }),
      title: {
        language: 'pt',
        text: rawHtml('Um tambor sámi restituído: culturas originárias europeias e colonialismo no Ártico'),
      },
      abstract: {
        language: 'en',
        text: rawHtml(
          '<p>The restitution of a Sámi drum confiscated in 1691 in Karasjok, present-day Norway, was made in early 2022. This good incorporates historical meaning, culture and own values as well as marks of colonization and inequalities in Sápmi. It can talk about the long coloniality and racist invisibilization in the far north of Europe and about the historical resistances and current processes for justice andreparation. A bibliographical synthesis is presented on the Eurocentric invention of races operated from the center of Europe in which it aimed particularly at the Sámi populations, their lands and cultures, with colonial, patriarchal and capacitist demarcations. Possible lines of intervention and reconfiguration of the work on biographical and bibliographical sources that sustain, encourage anddisseminate the incorporation of knowledge inherited and to be passed on by originary cultures with recognition and justice.</p>',
        ),
      },
      url: new URL('https://osf.io/ny6h2'),
    }),
  },
  {
    response: 'osf-preprints.json',
    expected: Preprint({
      authors: [{ name: Name('Tran Duc Hung Long'), orcid: undefined }],
      id: new OsfPreprintsPreprintId({ value: Doi('10.31219/osf.io/t9gbj') }),
      posted: Temporal.PlainDate.from({ year: 2021, month: 10, day: 11 }),
      title: {
        language: 'vi',
        text: rawHtml('Quy hoạch di sản: Một góc nhìn từ Hội An'),
      },
      abstract: {
        language: 'en',
        text: rawHtml(
          '<p>This article takes a look at the state of preservation in Hoi An, which is a world heritage and a famous tourist attraction in central Vietnam.</p>',
        ),
      },
      url: new URL('https://osf.io/t9gbj'),
    }),
  },
  {
    response: 'osf-preprints-short-title.json',
    expected: Preprint({
      authors: [{ name: Name('Zane Orin Whitcomb'), orcid: OrcidId('0009-0003-0457-2276') }],
      id: new OsfPreprintsPreprintId({ value: Doi('10.31219/osf.io/4k26r_v11') }),
      posted: Temporal.PlainDate.from({ year: 2025, month: 8, day: 11 }),
      title: {
        language: 'en',
        text: rawHtml('Civil Propaganda'),
      },
      abstract: {
        language: 'en',
        text: rawHtml(
          '<p>Abstract: This essay introduces the concept of “civil propaganda,” a propaganda machine that is fully citizen runned and funded. Citizens use social media to do the dirty work of governments and promote self defeating strategies to fight back fascism. Using social media posts as examples, I look into the growing calls to alienate “Trump supporting Latinos,” who may just be victims. How Trump may have won some Latino communities through false pretenses. Those pretenses are the foundation of an ever evolving oppressive system. Finally, how liberals contribute to these polarized ecosystems they wish to dismantle.</p>',
        ),
      },
      url: new URL('https://osf.io/4k26r_v11'),
    }),
  },
  {
    response: 'psyarxiv.json',
    expected: Preprint({
      authors: [{ name: Name('JingHao MA') }],
      id: new PsyarxivPreprintId({ value: Doi('10.31234/osf.io/hq8sd_v1') }),
      posted: Temporal.PlainDate.from({ year: 2025, month: 8, day: 21 }),
      title: {
        language: 'ja',
        text: rawHtml('意味的類似度を用いたテキストからの未知知見検出法 --ディープラーニングによるアプローチ--'),
      },
      abstract: {
        language: 'en',
        text: rawHtml(
          "<p>This study explores an efficient method to extract novel insights from free-text data using Semantic Textual Similarity (STS). With the growing use of social media platforms like X (formerly Twitter), large-scale free-text data has become a valuable resource for real-time analysis in various fields. Traditional manual classification methods struggle with the vast and diverse datasets, necessitating computational approaches like Natural Language Processing (NLP).The proposed method employs STS to prioritize text analysis by measuring semantic similarity between existing insights and new data, streamlining the discovery process for previously unobserved insights. Evaluations using two datasets—one on public opinions about a film company and another on microaggressions experienced by Chinese students in Japan—demonstrated the model's effectiveness. Results showed that the STS-based approach significantly outperforms random sampling in detecting novel insights efficiently, even in multilingual and small datasets.</p>",
        ),
      },
      url: new URL('https://osf.io/hq8sd_v1'),
    }),
  },
  {
    response: 'africarxiv-osf.json',
    expected: Preprint({
      authors: [{ name: Name('Abdoul kafid Chabi TOKO KOUTOGUI') }],
      id: new AfricarxivOsfPreprintId({ value: Doi('10.31730/osf.io/yv9az') }),
      posted: Temporal.PlainDate.from({ year: 2019, month: 9, day: 10 }),
      title: {
        language: 'fr',
        text: rawHtml('LE FINANCEMENT PARTICIPATIF\u00a0: UNE ALTERNATIVE AU FINANCEMENT AGRICOLE AU BENIN'),
      },
      abstract: {
        language: 'en',
        text: rawHtml(
          '<p>The Beninese agricultural sector suffers mainly from a lack of financing. This study, conducted on a random sample of 150 households in Parakou commune, shows that participatory financing with a counterpart in agricultural product is an alternative to financing the production of local farms. Food among the population of Parakou consists mainly of cereals, particularly maize (according to 75% of households surveyed). Non-agricultural households purchase agricultural products according to their purchasing power and the economic situation. This study confirms that people are suffering from social injustice caused by an increase in product prices caused by the agricultural financing activity of loan sharks. It should be noted that 75% of households are willing to adopt the participatory financing proposed in this article. Households are ready to buy at an average price of 12.172 XOF/Kg.</p>',
        ),
      },
      url: new URL('https://osf.io/yv9az'),
    }),
  },
  {
    response: 'science-open.json',
    expected: Preprint({
      authors: [
        { name: Name('Antonia Schrader'), orcid: OrcidId('0000-0001-7080-634X') },
        { name: Name('Alexander Grossmann'), orcid: OrcidId('0000-0001-9169-5685') },
        { name: Name('Michael Reiche') },
      ],
      id: new ScienceOpenPreprintId({ value: Doi('10.14293/s2199-1006.1.sor-.ppx3ec5.v1') }),
      posted: Temporal.PlainDate.from({ year: 2018, month: 9, day: 17 }),
      title: {
        language: 'en',
        text: rawHtml('Towards a sustainable Open Access monograph publishing workflow for academic institutions'),
      },
      abstract: {
        language: 'en',
        text: rawHtml(
          '<p>Across the world, there is a growing interest in Open Access (OA) publishing. Therefore, OA publishing has become a trend and is of key importance to the scientific community. However, observing the publication landscape in Germany leads to a striking finding of very different approaches. In particular, OA book publishing is still in relatively early stages, leading to OA books being much less frequently published than OA journal articles. However, although well-established publishers offer the publication of OA books, only certain researchers can actually publish, because of high Book Processing Charges (BPCs). In contrast to such publishers, university presses publish books as OA without any or at significantly lower charges; however, university presses are often inadequately staffed and do not have the technical know-how of the state-of-the-art publishing of OA books possessed by well-established publishers.</p>\n\n<p>For these reasons, our research project aims to develop an ideal and transferable publication workflow for OA books that is both cost-effective and personnel-efficient as well as media-neutral to enable universities to publish their publications as OA. To this end, a one-day meeting with stakeholders of the publication landscape was held in June 2018 at the University of Applied Science in Leipzig, Germany. During the meeting, the stakeholders were asked to present their views on the current situation and also the lessons learned and the shortcomings of the existing approaches.</p>\n\n<p>As a result, the observation was confirmed that the publication landscape is very heterogeneous and that there are no standardised interfaces and no harmonised practices for publishing OA books. Furthermore, in a discussion with the stakeholders during the second part of the meeting, further various issues of OA book publishing were revealed that have to be considered. Additionally, the various challenges and wishes of the stakeholders could be classified into five topic areas.</p>\n\n<p>These findings illustrate that the primary task of the research project has to be the analysis of the existing publishing workflows and abstracting generally valid processes that are needed to publish OA books. Additionally, the further issues of OA book publishing, mentioned by the stakeholders, have to be addressed during the development. The five topic areas will help reduce the complexity of this project.</p>',
        ),
      },
      url: new URL('https://scienceopen.com/hosted-document?doi=10.14293/S2199-1006.1.SOR-.PPX3EC5.v1'),
    }),
  },
  {
    response: 'edarxiv.json',
    expected: Preprint({
      authors: [
        { name: Name('Stefan T. Siegel'), orcid: OrcidId('0000-0002-7065-1306') },
        { name: Name('Astrid Krummenauer-Grasser') },
        { name: Name('Christine Stahl') },
      ],
      id: new EdarxivPreprintId({ value: Doi('10.35542/osf.io/dqw5h') }),
      posted: Temporal.PlainDate.from({ year: 2022, month: 5, day: 16 }),
      title: {
        language: 'de',
        text: rawHtml(
          'Lehrbezogenes Wissensmanagement in der Hochschullehre: Entwicklung, Beschreibung und Einsatzmöglichkeiten des Reflexionsinstruments LeWiMa',
        ),
      },
      abstract: {
        language: 'de',
        text: rawHtml(
          '<p>Einer ihrer Kerntätigkeiten nachkommend, erarbeiten Hochschuldozierende jedesSemester unter Einsatz personeller, zeitlicher und finanzieller Ressourcen eineVielzahl an Lehrkonzepten und Lehr-/Lernmaterialien. Lehrbezogenem Wissensmanagement, d. h. der systematischen, effizienten und nachhaltigen Nutzung von Wissen im Kontext Lehre, wird bis dato häufig wenig Bedeutung beigemessen. Das übergreifende Ziel bestand deshalb darin, ein theoriebasiertes und praktikables Reflexionsinstrument zu entwickeln, das es Dozierenden ermöglicht, ihr pädagogisches Arbeitshandeln respektive ihren Umgang mit lehrbezogenem Wissen aus einer wissensmanagementtheoretischen Perspektive in den Blick zu nehmen. In diesem Beitrag beschreiben wir die theoretische Fundierung, die Entwicklung, den Aufbau und wesentliche Einsatzmöglichkeiten des Instruments (LeWiMa). Es soll Dozierenden dabei helfen, ihr lehrbezogenes Wissensmanagement systematisch zu reflektieren, etwaige Verbesserungspotenziale, Kompetenz- und Fortbildungsbedarfe zu erkennen und bedarfsorientierte Maßnahmen zu ergreifen, durch die sie ihre Lehre mittel- und langfristig effizienter, systematischer, offener und nachhaltiger gestalten können.</p>',
        ),
      },
      url: new URL('https://osf.io/dqw5h'),
    }),
  },
  {
    response: 'chemrxiv.json',
    expected: Preprint({
      authors: [
        { name: Name('Benjamin Mudrak'), orcid: OrcidId('0000-0002-2805-5690') },
        { name: Name('Sara Bosshart') },
        { name: Name('Wolfram Koch') },
        { name: Name('Allison Leung') },
        { name: Name('Donna Minton') },
        { name: Name('Mitsuo Sawamoto') },
        { name: Name('Sarah Tegen') },
      ],
      id: new ChemrxivPreprintId({ value: Doi('10.26434/chemrxiv-2022-w0jzh-v2') }),
      posted: Temporal.PlainDate.from({ year: 2023, month: 1, day: 18 }),
      title: {
        language: 'en',
        text: rawHtml('Five Years of ChemRxiv: Where We Are and Where We Go From Here'),
      },
      abstract: {
        language: 'en',
        text: rawHtml(
          '<p>ChemRxiv was launched on August 15, 2017 to provide researchers in chemistry and related fields a home for the immediate sharing of their latest research. In the past five years, ChemRxiv has grown into the premier preprint server for the chemical sciences, with a global audience and a wide array of scholarly content that helps advance science more rapidly. On the service\u2019s fifth anniversary, we would like to reflect on the past five years and take a look at what is next for ChemRxiv.</p>',
        ),
      },
      url: new URL('https://chemrxiv.org/engage/chemrxiv/article-details/63c6eb6f5ab313638caace49'),
    }),
  },
  {
    response: 'authorea.json',
    expected: Preprint({
      abstract: {
        language: 'en',
        text: rawHtml(
          '<p>Some properties of the Dawson Integral are presented first in the current work, followed by the introduction of the Dawson Integral Transform. Iteration identities and relationships, similar to the Parseval Goldstein type, are established involving various well-known integral transforms, such as the Laplace Transform, the L 2 -Transform, and the Dawson Integral for the new integral transform. Furthermore, improper integrals of well-known functions, including the Dawson Integral, Exponential Integral, and the Macdonald Function, are evaluated using the results obtained.</p>',
        ),
      },
      authors: [
        { name: Name('Osman Yurekli'), orcid: OrcidId('0000-0002-2160-6138') },
        { name: Name('Durmuş ALBAYRAK') },
        { name: Name('Fatih AYLIKCI') },
        { name: Name('Neşe Dernek') },
      ],
      id: new AuthoreaPreprintId({ value: Doi('10.22541/au.169147825.53935627/v1') }),
      posted: Temporal.PlainDate.from({ year: 2023, month: 8, day: 8 }),
      title: {
        language: 'en',
        text: rawHtml('The Dawson Transform and its Applications'),
      },
      url: new URL(
        'https://www.authorea.com/users/650382/articles/658890-the-dawson-transform-and-its-applications?commit=01d29945f3c355adc7d8a88d50b80a32f9ec078e',
      ),
    }),
  },
  {
    response: 'advance.json',
    expected: Preprint({
      abstract: undefined,
      authors: [
        { name: Name('Le Khanh Tuan'), orcid: OrcidId('0000-0002-7115-1725') },
        { name: Name('Thi Ngoc Nguyen') },
        { name: Name('Kieu Hung Ly') },
        { name: Name('Thi Thanh') },
        { name: Name('Ha Dang') },
        { name: Name('Van Anh') },
        { name: Name('Hai Tong') },
      ],
      id: new AdvancePreprintId({ value: Doi('10.31124/advance.172416255.59522334/v1') }),
      posted: Temporal.PlainDate.from({ year: 2024, month: 8, day: 20 }),
      title: {
        language: 'en',
        text: rawHtml("Policy Recommendations for Blended Learning in Vietnam's Colleges and Universities"),
      },
      url: new URL(
        'https://advance.sagepub.com/users/812679/articles/1216107-policy-recommendations-for-blended-learning-in-vietnam-s-colleges-and-universities?commit=59bf4695a5ff4b5ed0ca0b35ac8f48928a94aaae',
      ),
    }),
  },
  {
    response: 'curvenote.json',
    expected: Preprint({
      abstract: {
        language: 'en',
        text: rawHtml(
          '<p>The ability to build upon existing knowledge is fundamental to the process of science. Yet, despite the rapid advancement of science, the methods for citing and referencing content have remained surprisingly static. Today, we’re on the brink of transforming how we interact with scientific literature and educational content. The Curvenote team has been working in the MyST Markdown ecosystem to simplify the ways to reference and embed figures directly into publications. We are starting this process by integrating a <a href="https://mystmd.org/guide/external-references#tbl-syntax-xref">simple markdown syntax for hover-references</a>, which aims to not only streamline referencing academic citations but also enhance the readability and interactive capacity of scholarly articles. This blog post explores the importance of scientific reuse, as the driving FAIR principle, and introduces new tools to reshape how knowledge is reused, shared, and improved in the scientific community.</p>',
        ),
      },
      authors: [{ name: Name('Rowan Cockett'), orcid: OrcidId('0000-0002-7859-8394') }],
      id: new CurvenotePreprintId({ value: Doi('10.62329/fmdw8234') }),
      posted: Temporal.PlainDate.from({ year: 2024, month: 5, day: 11 }),
      title: {
        language: 'en',
        text: rawHtml('Embracing Reuse in Scientific Communication'),
      },
      url: new URL('https://doi.curvenote.com/10.62329/FMDW8234'),
    }),
  },
  {
    response: 'eartharxiv.json',
    expected: Preprint({
      abstract: {
        language: 'en',
        text: rawHtml(
          '<p>For many applications in environmental remote sensing, the interpretation of a given measurement depends strongly on what time of year the measurement was taken. This is particularly the case for phenology studies concerned with identifying when plant developmental transitions occur, but it is also true for a wide range of applications including vegetation species classification, crop yield estimation, and more. This study explores the use of Fisher Discriminant Analysis (FDA) as a method for extracting time-resolved information from multivariate environmental time series data. FDA is useful because it can be applied to multivariate input data and, for phenological estimation problems, produces a transformation that is physically interpretable. This work contains both theoretical and applied components. First, we use FDA to demonstrate the time-resolved nature of phenological information. Where curve-fitting and other commonly used data transformations that are sensitive to variation throughout a full time series, we show how FDA identifies application-relevant variation in specific variables at specific points in time. Next, we apply FDA to estimate county-average corn planting dates in the United States corn belt. We find that using multivariate data inputs can reduce prediction RMSE (in days) by 20% relative to models using only univariate inputs. We also compare FDA (which is linear) to nonlinear planting date estimation models based on curve-fitting and random forest estimators. We find that multivariate FDA models significantly improve on univariate curve-fitting and have comparable performance when using the same univariate inputs (despite the linearity of FDA). We also find that FDA-based approaches have lower RMSE than random forest in all configurations. Finally, we interpret FDA coefficients for individual measurements sensitive to vegetation density, land surface temperature, and soil moisture by relating them to physical mechanisms indicative of earlier or later planting.</p>',
        ),
      },
      authors: [
        { name: Name('Conor Doherty'), orcid: OrcidId('0000-0003-2637-0029') },
        { name: Name('Meagan Mauter') },
      ],
      id: new EartharxivPreprintId({ value: Doi('10.31223/x5h94p') }),
      posted: Temporal.PlainDate.from({ year: 2022, month: 10, day: 26 }),
      title: {
        language: 'en',
        text: rawHtml(
          'Fisher Discriminant Analysis for Extracting Interpretable Phenological Information from Multivariate Time Series Data',
        ),
      },
      url: new URL('https://eartharxiv.org/repository/view/4603/'),
    }),
  },
  {
    response: 'ecoevorxiv.json',
    expected: Preprint({
      abstract: {
        language: 'en',
        text: rawHtml(
          '<p>Coral reefs are under threat from disease as climate change alters environmental conditions. Rising temperatures exacerbate coral disease, but this relationship is likely complex as other factors also influence coral disease prevalence. To better understand this relationship, we meta-analytically examined 108 studies for changes in global coral disease over time alongside temperature, expressed using average summer sea surface temperature (SST) and cumulative heat stress as weekly sea surface temperature anomalies (WSSTAs). We found both rising average summer SST and WSSTA were associated with global increases in the mean and variability in coral disease prevalence. We showed global coral disease prevalence reached 9.92% compared to 3.16% in 1992, and the effect of \u2018year\u2019 became more stable (i.e., has lower variance), contrasting to the effects of the two temperature stressors. Regional patterns diverged over time and differed in response to average summer SST. Our model predicted that, under the same trajectory, 76.8% of corals would be diseased globally by 2100, even assuming moderate average summer SST and WSSTA. These results highlight the need for urgent action to mitigate coral disease. Mitigating the impact of rising ocean temperatures on coral disease alone is a complex challenge requiring global discussion and further study.</p>',
        ),
      },
      authors: [
        { name: Name('Samantha Burke') },
        { name: Name('Patrice Pottier') },
        { name: Name('Malgorzata Lagisz') },
        { name: Name('Erin Macartney') },
        { name: Name('Tracy Ainsworth') },
        { name: Name('Szymon Drobniak'), orcid: OrcidId('0000-0001-8101-6247') },
        { name: Name('Shinichi Nakagawa') },
      ],
      id: new EcoevorxivPreprintId({ value: Doi('10.32942/x2hp4p') }),
      posted: Temporal.PlainDate.from({ year: 2023, month: 1, day: 23 }),
      title: {
        language: 'en',
        text: rawHtml(
          'The impact of rising temperatures on the prevalence of coral diseases and its predictability: a global meta-analysis',
        ),
      },
      url: new URL('https://ecoevorxiv.org/repository/view/4833/'),
    }),
  },
  {
    response: 'engrxiv.json',
    expected: Preprint({
      abstract: undefined,
      authors: [{ name: Name('Yoji Yamato') }],
      id: new EngrxivPreprintId({ value: Doi('10.31224/2632') }),
      posted: Temporal.PlainDate.from({ year: 2022, month: 10, day: 20 }),
      title: {
        language: 'en',
        text: rawHtml('Study of FPGA logic reconfiguration during operation'),
      },
      url: new URL('https://engrxiv.org/preprint/view/2632/version/3806'),
    }),
  },
  {
    response: 'techrxiv.json',
    expected: Preprint({
      abstract: undefined,
      authors: [
        { name: Name('Shubhankar Kapoor'), orcid: OrcidId('0009-0002-1293-2377') },
        { name: Name('Adrian G Wills') },
        { name: Name('Johannes Hendriks') },
        { name: Name('Lachlan Blackhall') },
      ],
      id: new TechrxivPreprintId({ value: Doi('10.36227/techrxiv.170794036.66542348/v1') }),
      posted: Temporal.PlainDate.from({ year: 2024, month: 2, day: 14 }),
      title: {
        language: 'en',
        text: rawHtml('Maximum Likelihood Estimation of Line Parameters for a Nonlinear Model of Distribution Grids'),
      },
      url: new URL(
        'https://www.techrxiv.org/users/742533/articles/717019-maximum-likelihood-estimation-of-line-parameters-for-a-nonlinear-model-of-distribution-grids?commit=29e9663eee4360bed385b5b25c2106da4426a3aa',
      ),
    }),
  },
  {
    response: 'umsida.json',
    expected: Preprint({
      abstract: undefined,
      authors: [
        { name: Name("Rif'atul Ula") },
        { name: Name('Farikh Marzuqi Ammar'), orcid: OrcidId('0000-0002-0833-0659') },
      ],
      id: new UmsidaPreprintId({ value: Doi('10.21070/ups.10182') }),
      posted: Temporal.PlainDate.from({ year: 2026, month: 2, day: 13 }),
      title: {
        language: 'en',
        text: rawHtml(
          'Analysis of Arabic Language Learning Through Arabic Camp Program at Intrnational Community Center (ICC) Al Anshar Bahau Negeri Sembilan, Malaysia',
        ),
      },
      url: new URL('https://archive.umsida.ac.id/index.php/archive/preprint/view/10182/version/10175'),
    }),
  },
  {
    response: 'jmir-preprint.json',
    expected: Preprint({
      abstract: {
        language: 'en',
        text: rawHtml(
          '<h4>BACKGROUND</h4>\n\n<p>Emergency Medical Services (EMS) activations related to influenza-like illness (ILI) increased during the COVID-19 pandemic. Information about the characteristics of EMS activations related to ILI during the COVID-19 pandemic may inform prehospital planning for future pandemics.</p>\n\n<h4>OBJECTIVE</h4>\n\n<p>The objective of our study was to compare demographic, geographic, and other characteristics of EMS activations related to ILI using data from 2019 (before the pandemic) and 2020 (during the pandemic).</p>\n\n<h4>METHODS</h4>\n\n<p>We conducted a cross-sectional analysis of 2019 and 2020 EMS activation data from the National Emergency Medical Services Information System (NEMSIS). The outcome of interest was the number of EMS activations related to ILI. Rates (the number of EMS activations related to ILI divided by the total number of EMS activations initiated with a 9-1-1 call that resulted in patient contact multiplied by 1,000), confidence intervals, and P-values were calculated by year for age, sex, race / ethnicity, census region, census division, urbanicity, primary method of payment, patient disposition, barriers to patient care, and patient destination to assess whether there were significant differences in the rates between years. The percentage change per 1,000 EMS activations from 2019 to 2020 was calculated in addition to rates by quarter for each year to compare trends.</p>\n\n<h4>RESULTS</h4>\n\n<p>There were 21,278,998 total EMS activations in 2019 and 26,923,354 in 2020. The rate of EMS activations related to ILI was 153.4/1,000 (n=3,263,713) in 2019 and 174.6/1,000 (n=4,701,617) in 2020. Rates of EMS activations related to ILI in 2020 were statistically different (P&lt;.001) from 2019 for all demographic, geographic, and other characteristics. The overall rate of EMS activations related to ILI increased by 13.8% from 2019 to 2020. Some of the largest percentage increases in rates between years were for EMS activations that included Hispanic or Latino patients (33.1%), EMS activations in the Middle Atlantic census division (42.0%), and EMS activations with language barriers between the patient and the EMS clinician (39.6%). Quarterly rates of EMS activations related to ILI for EMS activations that included Hispanic or Latino patients and for EMS activations with language barriers between the patient and the EMS clinician were larger during 2020 than during 2019 for all quarters.</p>\n\n<h4>CONCLUSIONS</h4>\n\n<p>Compared to 2019, rates of EMS activations related to ILI during 2020 increased for EMS activations that included Hispanic or Latino patients, occurred in the Middle Atlantic census division, and demonstrated language barriers between the patient and the EMS clinician. Further studies are needed to investigate the health impacts of language barriers between the patient and EMS clinician during prehospital care. Prehospital planning efforts that include testing and implementing strategies to address potential language barriers between the patient and the EMS clinician during EMS activations are warranted.</p>',
        ),
      },
      authors: [
        { name: Name('Kim Gadsden-Knowles'), orcid: OrcidId('0000-0002-9657-5110') },
        { name: Name('Ramal Moonesinghe'), orcid: undefined },
        { name: Name('Benjamin Fisher'), orcid: undefined },
        { name: Name('Angela Child'), orcid: undefined },
        { name: Name('Umed A Ajani'), orcid: undefined },
      ],
      id: new JmirPreprintId({ value: Doi('10.2196/preprints.96189') }),
      posted: Temporal.PlainDate.from({ year: 2026, month: 3, day: 26 }),
      title: {
        language: 'en',
        text: rawHtml(
          'Comparison of Influenza-Like Illness Emergency Medical Services Activation Characteristics in the United States During 2019 and 2020: Cross Sectional Analysis (Preprint)',
        ),
      },
      url: new URL('https://preprints.jmir.org/preprint/96189'),
    }),
  },
  {
    response: 'lifecycle-journal.json',
    expected: Preprint({
      abstract: {
        language: 'en',
        text: rawHtml(
          "<p>This preregistered study replicates and expands the seminal work of Amiel and Cowell (1992) on public understanding of fundamental income inequality axioms. The original study, conducted with university students, revealed surprisingly limited support for key principles widely accepted in inequality research—most notably the transfer principle, which states that transferring income from a richer to a poorer person (without reversing their rank order) reduces inequality. Only 62% of students endorsed this principle when framed verbally and 35% when framed numerically, despite its central role in inequality measurement. The current study evaluates whether these findings replicate in a sample (~3,300 adults) representative of the adult population with respect to gender, age, and education, and examines the broader behavioral and attitudinal implications of accepting the transfer principle. The study tests four hypotheses. First, we assess whether support for the transfer principle remains highly contentious (H1). Second, we evaluate whether, consistent with prior evidence, it is the least supported among core axioms—scale invariance, translation invariance, replication invariance, and decomposability—when presented numerically (H2). Third, we examine whether endorsing the transfer principle is associated with stronger preferences for redistribution by public and private actors (H3). Fourth, we test whether endorsement predicts higher inequality aversion, measured through participants' willingness to accept efficiency losses in redistribution and, in an incentivized condition, their decision to donate part of their bonus to an inequality-reducing organization (H4). The study includes two experimental treatments aimed at enhancing participants' comprehension and effort: a visual cues condition that presents proportional depictions of income distributions, and an incentivized condition that offers bonuses for providing non-illogical answers. Furthermore, the study explores how support for the axioms relates to contemporary measures of inequality perception and evaluation.</p>",
        ),
      },
      authors: [
        { name: Name('Cristóbal Moya'), orcid: OrcidId('0000-0002-7176-4775') },
        { name: Name('Carsten Schröder'), orcid: OrcidId('0000-0002-6406-595X') },
        { name: Name('Philipp Lersch'), orcid: OrcidId('0000-0003-3863-8301') },
      ],
      id: new LifecycleJournalPreprintId({ value: Doi('10.71240/lcyc.724372') }),
      posted: Temporal.PlainDate.from({ year: 2025, month: 12, day: 17 }),
      title: {
        language: 'en',
        text: rawHtml(
          'Public Understanding of Inequality: Support for Inequality Expert Principles, Redistribution Preferences and Inequality Aversion',
        ),
      },
      url: new URL('https://lifecycle-flax.fly.dev/journal/articles//69/index.html'),
    }),
  },
  {
    response: 'biorxiv-withdrawn.json',
    expected: WithdrawnPreprint({
      abstract: {
        language: 'en',
        text: rawHtml(
          '<h4>Withdrawal Statement</h4>\n\n<p>The authors have withdrawn this manuscript because this preprint was merged with the preprint BIORXIV/2025/658355. Therefore, the authors do not wish this work to be cited as reference for the project. If you have any questions, please contact the corresponding author. The correct preprint can be found at <a href="https://doi.org/10.1101/2025.06.06.658355">https://doi.org/10.1101/2025.06.06.658355</a></p>',
        ),
      },
      authors: [
        { name: Name('Chloe M. Murrell'), orcid: OrcidId('0000-0002-2864-6079') },
        { name: Name('Ximena A. Olarte-Castillo'), orcid: OrcidId('0000-0001-5310-9622') },
        { name: Name('Xiyu Wang'), orcid: OrcidId('0009-0007-1673-6046') },
        { name: Name('Aiman Sabaawy'), orcid: OrcidId('0009-0002-0254-3394') },
        { name: Name('Laura W. Alexander'), orcid: OrcidId('0009-0009-9857-5817') },
        { name: Name('Grace E. Gonzalez'), orcid: OrcidId('0009-0001-7814-3445') },
        { name: Name('Joel J. Brown'), orcid: OrcidId('0000-0002-3608-6745') },
        { name: Name('Kristina Ceres'), orcid: OrcidId('0000-0002-6682-0031') },
        { name: Name('Massimiliano S. Tagliamonte'), orcid: OrcidId('0000-0003-2699-7331') },
        { name: Name('Nagi Hashimoto') },
        { name: Name('Yining Sun'), orcid: OrcidId('0009-0004-7806-4992') },
        { name: Name('Jordan D. Zehr') },
        { name: Name('Gayatri Anil'), orcid: OrcidId('0000-0002-0956-7279') },
        { name: Name('Aine Lehane'), orcid: OrcidId('0000-0002-3045-3858') },
        { name: Name('Emily M. Mader'), orcid: OrcidId('0000-0003-2590-3540') },
        { name: Name('Natalie Bailey'), orcid: OrcidId('0009-0008-4667-9094') },
        { name: Name('Marie V. Lilly'), orcid: OrcidId('0000-0001-9471-4108') },
        { name: Name('Laura D. Plimpton'), orcid: OrcidId('0000-0002-2632-9272') },
        { name: Name('Ursula E. A. Bergwerff') },
        { name: Name('Guillaume Reboul') },
        { name: Name('Cameron Yi-Jun Guan'), orcid: OrcidId('0009-0008-7133-9032') },
        { name: Name('Kelly L. Sams'), orcid: OrcidId('0000-0002-1404-0885') },
        { name: Name('Sita Sahithi Mullapudi') },
        { name: Name('Lauren Singh') },
        { name: Name('Ethan Seiz') },
        { name: Name('Nisha Khatri'), orcid: OrcidId('0009-0006-6261-3883') },
        { name: Name('Braxton Sizemore'), orcid: OrcidId('0009-0002-9200-2101') },
        { name: Name('Sebastian Llanos-Soto'), orcid: OrcidId('0000-0003-0110-041X') },
        { name: Name('Rebecca Tallmadge'), orcid: OrcidId('0000-0002-7466-5449') },
        { name: Name('Patrick K. Mitchell'), orcid: OrcidId('0000-0001-6848-0846') },
        { name: Name('Renee Anderson') },
        { name: Name('Ellie Bourgikos'), orcid: OrcidId('0009-0005-2777-2101') },
        { name: Name('Chantal B.F. Vogels'), orcid: OrcidId('0000-0003-0027-6480') },
        { name: Name('Alexander T. Ciota'), orcid: OrcidId('0000-0001-6589-4728') },
        { name: Name('Victoria Schnurr') },
        { name: Name('Jennifer Grenier'), orcid: OrcidId('0000-0002-0928-7971') },
        { name: Name('Xavier Berthet') },
        { name: Name('Joellen M. Lampman') },
        { name: Name('Stephen G. Ladd-Wilson'), orcid: OrcidId('0000-0002-9082-9474') },
        { name: Name('Ana I. Bento'), orcid: OrcidId('0000-0001-7728-007X') },
        { name: Name('Laura C. Harrington'), orcid: OrcidId('0000-0002-2143-2051') },
        { name: Name('Maria Diuk-Wasser'), orcid: OrcidId('0000-0001-8809-3050') },
        { name: Name('Carla Mavian'), orcid: OrcidId('0000-0003-3819-5520') },
        { name: Name('Laura B. Goodman'), orcid: OrcidId('0000-0002-8327-3092') },
      ],
      id: new BiorxivPreprintId({ value: Doi('10.1101/2025.06.08.658352') }),
      posted: Temporal.PlainDate.from({ year: 2025, month: 6, day: 8 }),
      title: {
        language: 'en',
        text: rawHtml(
          'A Comprehensive Hybrid Capture Sequencing Platform for Tick-borne Disease Detection Reveals Zoonotic Emerging Pathogens in a Weather and Vector Transition Zone',
        ),
      },
    }),
  },
  {
    response: 'chemrxiv-withdrawn.json',
    expected: WithdrawnPreprint({
      abstract: {
        language: 'en',
        text: rawHtml(
          "<p>This preprint was retracted at the authors' request because it included an author that did not meet authorship criteria.</p>",
        ),
      },
      id: new ChemrxivPreprintId({ value: Doi('10.26434/chemrxiv-2024-k207c') }),
      posted: Temporal.PlainDate.from({ year: 2024, month: 6, day: 2 }),
    }),
  },
  {
    response: 'preprintsorg-withdrawn.json',
    expected: WithdrawnPreprint({
      authors: [
        { name: Name('Saadallah EL Darazi'), orcid: OrcidId('0009-0002-3877-0134') },
        { name: Name('Khaled Kaja') },
        { name: Name('Lanson Burrows Jones Jr.') },
        { name: Name('Ryan Duarte') },
      ],
      id: new PreprintsorgPreprintId({ value: Doi('10.20944/preprints202508.0958.v1') }),
      posted: Temporal.PlainDate.from({ year: 2025, month: 8, day: 14 }),
      title: {
        language: 'en',
        text: rawHtml('The Electron as a Möbius-Wrapped Photon: A Node-Based Reconstruction of Atomic Structure'),
      },
    }),
  },
  {
    response: 'preprintsorg-withdrawn-encoded-html.json',
    expected: WithdrawnPreprint({
      authors: [{ name: Name('Felipe Leal Valentim'), orcid: OrcidId('0000-0002-9740-2940') }],
      id: new PreprintsorgPreprintId({ value: Doi('10.20944/preprints202511.1114.v1') }),
      posted: Temporal.PlainDate.from({ year: 2025, month: 11, day: 17 }),
      title: { language: 'en', text: rawHtml('Identification of Molecular Signature for Heart Ischemia Diagnosis') },
    }),
  },
  {
    response: 'psyarxiv-withdrawn.json',
    expected: WithdrawnPreprint({
      id: new PsyarxivPreprintId({ value: Doi('10.31234/osf.io/ghfzw_v1') }),
      posted: Temporal.PlainDate.from({ year: 2025, month: 8, day: 1 }),
    }),
  },
  {
    response: 'engrxiv-withdrawn-brackets.json',
    expected: WithdrawnPreprint({
      abstract: { language: 'en', text: rawHtml('<p>Withdrawn due to plagiarism.</p>') },
      authors: [{ name: Name('Shruti Hardia'), orcid: OrcidId('0009-0005-1925-1402') }],
      id: new EngrxivPreprintId({ value: Doi('10.31224/5321') }),
      posted: Temporal.PlainDate.from({ year: 2025, month: 9, day: 8 }),
      title: { language: 'en', text: rawHtml('A Scalable System for Software Repository Analysis and Retrieval') },
    }),
  },
  {
    response: 'engrxiv-removed.json',
    expected: WithdrawnPreprint({
      authors: [{ name: Name('S M Nazmuz Sakib') }],
      id: new EngrxivPreprintId({ value: Doi('10.31224/2288') }),
      posted: Temporal.PlainDate.from({ year: 2022, month: 4, day: 19 }),
      title: {
        language: 'en',
        text: rawHtml(
          'Using Machine Learning Methods and vis-NIRS in Screening of GMO, Non-GMO, and Hybrids of Brassica',
        ),
      },
    }),
  },
  {
    response: 'ess-retracted.json',
    expected: WithdrawnPreprint({
      abstract: {
        language: 'en',
        text: rawHtml(
          '<p>This preprint was inadvertently submitted twice. This duplicate has been removed. The current version of the work is available here: doi.org/10.22541/essoar.15003568/v1</p>',
        ),
      },
      id: new AuthoreaPreprintId({ value: Doi('10.22541/essoar.15005505/v1') }),
      posted: Temporal.PlainDate.from({ year: 2026, month: 7, day: 1 }),
      title: { language: 'en', text: rawHtml('Surface waves on the dawn and dusk flanks of Jupiter’s magnetopause') },
    }),
  },
  {
    response: 'ssrn-retracted.json',
    expected: WithdrawnPreprint({
      abstract: {
        language: 'en',
        text: rawHtml(
          '<p>Steganographers agree that highly-available theory are an interesting new topic in the field of cryptoanalysis, and end-users concur. In our research, we prove the visualization of model checking, which embodies the compelling principles of steganography [5]. Here, we confirm that RAID and symmetric encryption can cooperate to answer this quagmire.</p>',
        ),
      },
      authors: [
        { name: Name('Cesare Cavalcanti') },
        { name: Name('Michael Beyer') },
        { name: Name('Stefan Goldschmidt') },
      ],
      id: new SsrnPreprintId({ value: Doi('10.2139/ssrn.2287453') }),
      posted: 2013,
      title: { language: 'en', text: rawHtml('Visualizing Simulated Annealing Using Empathic Symmetries') },
    }),
  },
  {
    response: 'psyarxiv-removed-policy-violations.json',
    expected: WithdrawnPreprint({
      id: new PsyarxivPreprintId({ value: Doi('10.31234/osf.io/6gbpa_v1') }),
      posted: Temporal.PlainDate.from({ year: 2026, month: 1, day: 18 }),
    }),
  },
  {
    response: 'osf-preprints-retracted.json',
    expected: WithdrawnPreprint({
      abstract: {
        language: 'en',
        text: rawHtml(
          '<p>Retraction note:I retract this paper - initially I thought that the bacteria and the virus had integrations, but these turned out to be chimeric reads, a sequencing artifact. Please follow my other research thread that SARS-Cov2 is enabling anaerobic bacteria to colonize the lungs at https://osf.io/usztn/.</p>',
        ),
      },
      authors: [{ name: Name('Sandeep Chakraborty'), orcid: OrcidId('0000-0003-0455-0723') }],
      id: new OsfPreprintsPreprintId({ value: Doi('10.31219/osf.io/ktngw') }),
      posted: Temporal.PlainDate.from({ year: 2020, month: 2, day: 5 }),
      title: {
        language: 'en',
        text: rawHtml(
          'Sequencing data (N=3) shows Wuhan coronavirus integration in bacteria (Prevotella mostly). Sequencing artifact - or is the virus infecting both bacterial and human cells?',
        ),
      },
    }),
  },
  {
    response: 'osf-preprints-withdrawn-lowercase.json',
    expected: WithdrawnPreprint({
      abstract: { language: 'en', text: rawHtml('<p>Pending withdrawal.</p>') },
      authors: [{ name: Name('Neel Sirivara'), orcid: OrcidId('0009-0009-8390-936X') }],
      id: new OsfPreprintsPreprintId({ value: Doi('10.31219/osf.io/e53dy_v1') }),
      posted: Temporal.PlainDate.from({ year: 2023, month: 10, day: 21 }),
    }),
  },
])('turns a Crossref work response into a preprint ($response)', ({ response, expected }) =>
  Effect.gen(function* () {
    const actual = yield* pipe(
      FileSystem.FileSystem,
      Effect.andThen(fs => fs.readFileString(`test/ExternalApis/Crossref/WorkSamples/${response}`)),
      Effect.andThen(Schema.decodeUnknownEffect(Schema.fromJsonString(Crossref.WorkResponseSchema))),
      Effect.andThen(workToPreprint),
    )

    expect(actual).toStrictEqual(expected)
  }).pipe(Effect.provide([NodeFileSystem.layer, LanguageDetection.layerCld])),
)

it.effect.each([
  ['csh-press-journal.json'],
  ['f1000.json'],
  ['jmir-journal.json'],
  ['jmir-journal-correction.json'],
  ['scielo-journal.json'],
  ['science-open-journal-article.json'],
  ['wellcome-open-research.json'],
])('returns a specific error for non-Preprint work (%s)', ([response]) =>
  Effect.gen(function* () {
    const actual = yield* pipe(
      FileSystem.FileSystem,
      Effect.andThen(fs => fs.readFileString(`test/ExternalApis/Crossref/WorkSamples/${response}`)),
      Effect.andThen(Schema.decodeUnknownEffect(Schema.fromJsonString(Crossref.WorkResponseSchema))),
      Effect.andThen(workToPreprint),
      Effect.flip,
    )

    expect(actual._tag).toStrictEqual('NotAPreprint')
  }).pipe(Effect.provide([NodeFileSystem.layer, LanguageDetection.layerCld])),
)
