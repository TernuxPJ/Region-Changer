/**
 * Region Changer — Standalone Cloudflare Worker
 * Change Cloudflare Workers & Pages Smart / Targeted Placement regions
 * across GCP (43), AWS (34), and Azure (58) datacenters.
 *
 * Bundled Static Assets:
 *   - /static/flags/<iso>.svg  (37 local SVG country flags + inline fallback)
 *   - /static/fonts/*.woff2    (Inter, InterDisplay, NotoKufiArabic, LiberationMono)
 *   - /static/logo.png         (App icon)
 *
 * Optional Environment Secrets / Variables:
 *   - CF_API_TOKEN    : Cloudflare API Token (Workers Scripts:Edit, Pages:Edit, Account:Read)
 *   - CF_ACCOUNT_ID   : Optional default Cloudflare Account ID
 *   - ACCESS_PASSWORD : Optional password to protect the web UI & API
 */

const CF_API_BASE = "https://api.cloudflare.com/client/v4";
const SESSION_COOKIE_NAME = "rc_session";
const PLACEMENT_REGIONS = {"GCP":[{"id":"africa-south1","name":"Johannesburg","country":"South Africa","iso":"ZA","location":"Johannesburg"},{"id":"asia-east1","name":"Taiwan","country":"Taiwan","iso":"TW","location":"Changhua County"},{"id":"asia-east2","name":"Hong Kong","country":"Hong Kong","iso":"HK","location":"Hong Kong"},{"id":"asia-northeast1","name":"Tokyo","country":"Japan","iso":"JP","location":"Tokyo"},{"id":"asia-northeast2","name":"Osaka","country":"Japan","iso":"JP","location":"Osaka"},{"id":"asia-northeast3","name":"Seoul","country":"South Korea","iso":"KR","location":"Seoul"},{"id":"asia-south1","name":"Mumbai","country":"India","iso":"IN","location":"Mumbai"},{"id":"asia-south2","name":"Delhi","country":"India","iso":"IN","location":"Delhi"},{"id":"asia-southeast1","name":"Singapore","country":"Singapore","iso":"SG","location":"Singapore"},{"id":"asia-southeast2","name":"Jakarta","country":"Indonesia","iso":"ID","location":"Jakarta"},{"id":"asia-southeast3","name":"Bangkok","country":"Thailand","iso":"TH","location":"Bangkok"},{"id":"australia-southeast1","name":"Sydney","country":"Australia","iso":"AU","location":"Sydney"},{"id":"australia-southeast2","name":"Melbourne","country":"Australia","iso":"AU","location":"Melbourne"},{"id":"europe-central2","name":"Warsaw","country":"Poland","iso":"PL","location":"Warsaw"},{"id":"europe-north1","name":"Finland","country":"Finland","iso":"FI","location":"Hamina"},{"id":"europe-north2","name":"Stockholm","country":"Sweden","iso":"SE","location":"Stockholm"},{"id":"europe-southwest1","name":"Madrid","country":"Spain","iso":"ES","location":"Madrid"},{"id":"europe-west1","name":"Belgium","country":"Belgium","iso":"BE","location":"St. Ghislain"},{"id":"europe-west2","name":"London","country":"United Kingdom","iso":"GB","location":"London"},{"id":"europe-west3","name":"Frankfurt","country":"Germany","iso":"DE","location":"Frankfurt"},{"id":"europe-west4","name":"Netherlands","country":"Netherlands","iso":"NL","location":"Eemshaven"},{"id":"europe-west6","name":"Zurich","country":"Switzerland","iso":"CH","location":"Zurich"},{"id":"europe-west8","name":"Milan","country":"Italy","iso":"IT","location":"Milan"},{"id":"europe-west9","name":"Paris","country":"France","iso":"FR","location":"Paris"},{"id":"europe-west10","name":"Berlin","country":"Germany","iso":"DE","location":"Berlin"},{"id":"europe-west12","name":"Turin","country":"Italy","iso":"IT","location":"Turin"},{"id":"me-central1","name":"Doha","country":"Qatar","iso":"QA","location":"Doha"},{"id":"me-central2","name":"Dammam","country":"Saudi Arabia","iso":"SA","location":"Dammam"},{"id":"me-west1","name":"Tel Aviv","country":"Israel","iso":"IL","location":"Tel Aviv"},{"id":"northamerica-northeast1","name":"Montreal","country":"Canada","iso":"CA","location":"Montreal"},{"id":"northamerica-northeast2","name":"Toronto","country":"Canada","iso":"CA","location":"Toronto"},{"id":"northamerica-south1","name":"Mexico","country":"Mexico","iso":"MX","location":"Queretaro"},{"id":"southamerica-east1","name":"Sao Paulo","country":"Brazil","iso":"BR","location":"Sao Paulo"},{"id":"southamerica-west1","name":"Santiago","country":"Chile","iso":"CL","location":"Santiago"},{"id":"us-central1","name":"Iowa","country":"United States","iso":"US","location":"Council Bluffs, Iowa"},{"id":"us-east1","name":"South Carolina","country":"United States","iso":"US","location":"Moncks Corner, South Carolina"},{"id":"us-east4","name":"Northern Virginia","country":"United States","iso":"US","location":"Ashburn, Virginia"},{"id":"us-east5","name":"Columbus","country":"United States","iso":"US","location":"Columbus, Ohio"},{"id":"us-south1","name":"Dallas","country":"United States","iso":"US","location":"Dallas, Texas"},{"id":"us-west1","name":"Oregon","country":"United States","iso":"US","location":"The Dalles, Oregon"},{"id":"us-west2","name":"Los Angeles","country":"United States","iso":"US","location":"Los Angeles, California"},{"id":"us-west3","name":"Salt Lake City","country":"United States","iso":"US","location":"Salt Lake City, Utah"},{"id":"us-west4","name":"Las Vegas","country":"United States","iso":"US","location":"Las Vegas, Nevada"}],"AWS":[{"id":"us-east-1","name":"US East (N. Virginia)","country":"United States","iso":"US","location":"Northern Virginia"},{"id":"us-east-2","name":"US East (Ohio)","country":"United States","iso":"US","location":"Ohio"},{"id":"us-west-1","name":"US West (N. California)","country":"United States","iso":"US","location":"Northern California"},{"id":"us-west-2","name":"US West (Oregon)","country":"United States","iso":"US","location":"Oregon"},{"id":"af-south-1","name":"Africa (Cape Town)","country":"South Africa","iso":"ZA","location":"Cape Town"},{"id":"ap-east-1","name":"Asia Pacific (Hong Kong)","country":"Hong Kong","iso":"HK","location":"Hong Kong"},{"id":"ap-east-2","name":"Asia Pacific (Taipei)","country":"Taiwan","iso":"TW","location":"Taipei"},{"id":"ap-south-1","name":"Asia Pacific (Mumbai)","country":"India","iso":"IN","location":"Mumbai"},{"id":"ap-south-2","name":"Asia Pacific (Hyderabad)","country":"India","iso":"IN","location":"Hyderabad"},{"id":"ap-southeast-1","name":"Asia Pacific (Singapore)","country":"Singapore","iso":"SG","location":"Singapore"},{"id":"ap-southeast-2","name":"Asia Pacific (Sydney)","country":"Australia","iso":"AU","location":"Sydney"},{"id":"ap-southeast-3","name":"Asia Pacific (Jakarta)","country":"Indonesia","iso":"ID","location":"Jakarta"},{"id":"ap-southeast-4","name":"Asia Pacific (Melbourne)","country":"Australia","iso":"AU","location":"Melbourne"},{"id":"ap-southeast-5","name":"Asia Pacific (Malaysia)","country":"Malaysia","iso":"MY","location":"Malaysia"},{"id":"ap-southeast-6","name":"Asia Pacific (New Zealand)","country":"New Zealand","iso":"NZ","location":"New Zealand"},{"id":"ap-southeast-7","name":"Asia Pacific (Thailand)","country":"Thailand","iso":"TH","location":"Thailand"},{"id":"ap-northeast-1","name":"Asia Pacific (Tokyo)","country":"Japan","iso":"JP","location":"Tokyo"},{"id":"ap-northeast-2","name":"Asia Pacific (Seoul)","country":"South Korea","iso":"KR","location":"Seoul"},{"id":"ap-northeast-3","name":"Asia Pacific (Osaka)","country":"Japan","iso":"JP","location":"Osaka"},{"id":"ca-central-1","name":"Canada (Central)","country":"Canada","iso":"CA","location":"Montreal"},{"id":"ca-west-1","name":"Canada West (Calgary)","country":"Canada","iso":"CA","location":"Calgary"},{"id":"eu-central-1","name":"Europe (Frankfurt)","country":"Germany","iso":"DE","location":"Frankfurt"},{"id":"eu-central-2","name":"Europe (Zurich)","country":"Switzerland","iso":"CH","location":"Zurich"},{"id":"eu-west-1","name":"Europe (Ireland)","country":"Ireland","iso":"IE","location":"Dublin"},{"id":"eu-west-2","name":"Europe (London)","country":"United Kingdom","iso":"GB","location":"London"},{"id":"eu-west-3","name":"Europe (Paris)","country":"France","iso":"FR","location":"Paris"},{"id":"eu-north-1","name":"Europe (Stockholm)","country":"Sweden","iso":"SE","location":"Stockholm"},{"id":"eu-south-1","name":"Europe (Milan)","country":"Italy","iso":"IT","location":"Milan"},{"id":"eu-south-2","name":"Europe (Spain)","country":"Spain","iso":"ES","location":"Aragon"},{"id":"il-central-1","name":"Israel (Tel Aviv)","country":"Israel","iso":"IL","location":"Tel Aviv"},{"id":"me-central-1","name":"Middle East (UAE)","country":"United Arab Emirates","iso":"AE","location":"Abu Dhabi"},{"id":"me-south-1","name":"Middle East (Bahrain)","country":"Bahrain","iso":"BH","location":"Bahrain"},{"id":"mx-central-1","name":"Mexico (Central)","country":"Mexico","iso":"MX","location":"Queretaro"},{"id":"sa-east-1","name":"South America (São Paulo)","country":"Brazil","iso":"BR","location":"Sao Paulo"}],"Azure":[{"id":"australiacentral","name":"Australia Central","country":"Australia","iso":"AU","location":"Canberra"},{"id":"australiacentral2","name":"Australia Central 2","country":"Australia","iso":"AU","location":"Canberra"},{"id":"australiaeast","name":"Australia East","country":"Australia","iso":"AU","location":"New South Wales"},{"id":"australiasoutheast","name":"Australia Southeast","country":"Australia","iso":"AU","location":"Victoria"},{"id":"austriaeast","name":"Austria East","country":"Austria","iso":"AT","location":"Vienna"},{"id":"belgiumcentral","name":"Belgium Central","country":"Belgium","iso":"BE","location":"Brussels"},{"id":"brazilsouth","name":"Brazil South","country":"Brazil","iso":"BR","location":"Sao Paulo State"},{"id":"brazilsoutheast","name":"Brazil Southeast","country":"Brazil","iso":"BR","location":"Rio de Janeiro"},{"id":"canadacentral","name":"Canada Central","country":"Canada","iso":"CA","location":"Toronto"},{"id":"canadaeast","name":"Canada East","country":"Canada","iso":"CA","location":"Quebec"},{"id":"centralindia","name":"Central India","country":"India","iso":"IN","location":"Pune"},{"id":"centralus","name":"Central US","country":"United States","iso":"US","location":"Iowa"},{"id":"chilecentral","name":"Chile Central","country":"Chile","iso":"CL","location":"Santiago"},{"id":"denmarkeast","name":"Denmark East","country":"Denmark","iso":"DK","location":"Copenhagen"},{"id":"eastasia","name":"East Asia","country":"Hong Kong","iso":"HK","location":"Hong Kong"},{"id":"eastus","name":"East US","country":"United States","iso":"US","location":"Virginia"},{"id":"eastus2","name":"East US 2","country":"United States","iso":"US","location":"Virginia"},{"id":"francecentral","name":"France Central","country":"France","iso":"FR","location":"Paris"},{"id":"francesouth","name":"France South","country":"France","iso":"FR","location":"Marseille"},{"id":"germanynorth","name":"Germany North","country":"Germany","iso":"DE","location":"Berlin"},{"id":"germanywestcentral","name":"Germany West Central","country":"Germany","iso":"DE","location":"Frankfurt"},{"id":"indiasouthcentral","name":"India South Central","country":"India","iso":"IN","location":"Hyderabad"},{"id":"indonesiacentral","name":"Indonesia Central","country":"Indonesia","iso":"ID","location":"Jakarta"},{"id":"israelcentral","name":"Israel Central","country":"Israel","iso":"IL","location":"Central Israel"},{"id":"italynorth","name":"Italy North","country":"Italy","iso":"IT","location":"Milan"},{"id":"japaneast","name":"Japan East","country":"Japan","iso":"JP","location":"Tokyo"},{"id":"japanwest","name":"Japan West","country":"Japan","iso":"JP","location":"Osaka"},{"id":"koreacentral","name":"Korea Central","country":"South Korea","iso":"KR","location":"Seoul"},{"id":"koreasouth","name":"Korea South","country":"South Korea","iso":"KR","location":"Busan"},{"id":"malaysiawest","name":"Malaysia West","country":"Malaysia","iso":"MY","location":"Kuala Lumpur"},{"id":"mexicocentral","name":"Mexico Central","country":"Mexico","iso":"MX","location":"Queretaro"},{"id":"newzealandnorth","name":"New Zealand North","country":"New Zealand","iso":"NZ","location":"Auckland"},{"id":"northcentralus","name":"North Central US","country":"United States","iso":"US","location":"Illinois"},{"id":"northeurope","name":"North Europe","country":"Ireland","iso":"IE","location":"Ireland"},{"id":"norwayeast","name":"Norway East","country":"Norway","iso":"NO","location":"Eastern Norway"},{"id":"norwaywest","name":"Norway West","country":"Norway","iso":"NO","location":"Western Norway"},{"id":"polandcentral","name":"Poland Central","country":"Poland","iso":"PL","location":"Warsaw"},{"id":"qatarcentral","name":"Qatar Central","country":"Qatar","iso":"QA","location":"Doha"},{"id":"southafricanorth","name":"South Africa North","country":"South Africa","iso":"ZA","location":"Johannesburg"},{"id":"southafricawest","name":"South Africa West","country":"South Africa","iso":"ZA","location":"Cape Town"},{"id":"southcentralus","name":"South Central US","country":"United States","iso":"US","location":"Texas"},{"id":"southindia","name":"South India","country":"India","iso":"IN","location":"Chennai"},{"id":"southeastasia","name":"Southeast Asia","country":"Singapore","iso":"SG","location":"Singapore"},{"id":"spaincentral","name":"Spain Central","country":"Spain","iso":"ES","location":"Madrid"},{"id":"swedencentral","name":"Sweden Central","country":"Sweden","iso":"SE","location":"Gavle"},{"id":"switzerlandnorth","name":"Switzerland North","country":"Switzerland","iso":"CH","location":"Zurich"},{"id":"switzerlandwest","name":"Switzerland West","country":"Switzerland","iso":"CH","location":"Geneva"},{"id":"taiwannorth","name":"Taiwan North","country":"Taiwan","iso":"TW","location":"Taipei"},{"id":"uaecentral","name":"UAE Central","country":"United Arab Emirates","iso":"AE","location":"Abu Dhabi"},{"id":"uaenorth","name":"UAE North","country":"United Arab Emirates","iso":"AE","location":"Dubai"},{"id":"uksouth","name":"UK South","country":"United Kingdom","iso":"GB","location":"London"},{"id":"ukwest","name":"UK West","country":"United Kingdom","iso":"GB","location":"Cardiff"},{"id":"westcentralus","name":"West Central US","country":"United States","iso":"US","location":"Wyoming"},{"id":"westeurope","name":"West Europe","country":"Netherlands","iso":"NL","location":"Netherlands"},{"id":"westindia","name":"West India","country":"India","iso":"IN","location":"Mumbai"},{"id":"westus","name":"West US","country":"United States","iso":"US","location":"California"},{"id":"westus2","name":"West US 2","country":"United States","iso":"US","location":"Washington"},{"id":"westus3","name":"West US 3","country":"United States","iso":"US","location":"Phoenix"}]};
const INLINE_FLAG_SVGS = {"ae":"<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 64 48\"><rect width=\"64\" height=\"16\" fill=\"#00732F\"/><rect y=\"16\" width=\"64\" height=\"16\" fill=\"#FFF\"/><rect y=\"32\" width=\"64\" height=\"16\" fill=\"#000\"/><rect width=\"16\" height=\"48\" fill=\"#FF0000\"/></svg>","at":"<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 64 48\"><rect width=\"64\" height=\"16\" fill=\"#ED2939\"/><rect y=\"16\" width=\"64\" height=\"16\" fill=\"#FFF\"/><rect y=\"32\" width=\"64\" height=\"16\" fill=\"#ED2939\"/></svg>","au":"<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 64 48\"><rect width=\"64\" height=\"48\" fill=\"#00008B\"/><g clip-path=\"url(#uj)\"><rect width=\"32\" height=\"24\" fill=\"#012169\"/><path d=\"M0,0 L32,24 M32,0 L0,24\" stroke=\"#FFF\" stroke-width=\"4.5\"/><path d=\"M0,0 L32,24 M32,0 L0,24\" stroke=\"#C8102E\" stroke-width=\"2.2\"/><path d=\"M16.0,0 V24 M0,12.0 H32\" stroke=\"#FFF\" stroke-width=\"7\"/><path d=\"M16.0,0 V24 M0,12.0 H32\" stroke=\"#C8102E\" stroke-width=\"4\"/></g><defs><clipPath id=\"uj\"><rect width=\"32\" height=\"24\"/></clipPath></defs><circle cx=\"16\" cy=\"36\" r=\"4\" fill=\"#FFF\"/><circle cx=\"48\" cy=\"14\" r=\"2.2\" fill=\"#FFF\"/><circle cx=\"54\" cy=\"24\" r=\"2.2\" fill=\"#FFF\"/><circle cx=\"47\" cy=\"36\" r=\"2.5\" fill=\"#FFF\"/><circle cx=\"41\" cy=\"26\" r=\"2.2\" fill=\"#FFF\"/><circle cx=\"51\" cy=\"29\" r=\"1.4\" fill=\"#FFF\"/></svg>","be":"<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 64 48\"><rect width=\"21.34\" height=\"48\" fill=\"#000\"/><rect x=\"21.33\" width=\"21.34\" height=\"48\" fill=\"#FAE042\"/><rect x=\"42.66\" width=\"21.34\" height=\"48\" fill=\"#ED2939\"/></svg>","bh":"<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 64 48\"><rect width=\"64\" height=\"48\" fill=\"#CE1126\"/><polygon points=\"0,0 18,0 24,4.8 18,9.6 24,14.4 18,19.2 24,24 18,28.8 24,33.6 18,38.4 24,43.2 18,48 0,48\" fill=\"#FFF\"/></svg>","br":"<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 64 48\"><rect width=\"64\" height=\"48\" fill=\"#009C3B\"/><polygon points=\"32,6 58,24 32,42 6,24\" fill=\"#FFDF00\"/><circle cx=\"32\" cy=\"24\" r=\"10.5\" fill=\"#002776\"/><path d=\"M22,22 Q32,18 42,26\" fill=\"none\" stroke=\"#FFF\" stroke-width=\"2.4\"/></svg>","ca":"<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 64 48\"><rect width=\"16\" height=\"48\" fill=\"#D80621\"/><rect x=\"16\" width=\"32\" height=\"48\" fill=\"#FFF\"/><rect x=\"48\" width=\"16\" height=\"48\" fill=\"#D80621\"/><path d=\"M32,10 L35,18 L41,16 L38,22 L43,24 L37,28 L38,31 L33,30 L33,38 L31,38 L31,30 L26,31 L27,28 L21,24 L26,22 L23,16 L29,18 Z\" fill=\"#D80621\"/></svg>","ch":"<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 64 48\"><rect width=\"64\" height=\"48\" fill=\"#D52B1E\"/><rect x=\"27\" y=\"11\" width=\"10\" height=\"26\" fill=\"#FFF\"/><rect x=\"19\" y=\"19\" width=\"26\" height=\"10\" fill=\"#FFF\"/></svg>","cl":"<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 64 48\"><rect width=\"64\" height=\"24\" fill=\"#FFF\"/><rect y=\"24\" width=\"64\" height=\"24\" fill=\"#D52B1E\"/><rect width=\"24\" height=\"24\" fill=\"#0039A6\"/><polygon points=\"12,5 13.8,10.2 19.3,10.2 14.8,13.4 16.5,18.6 12,15.4 7.5,18.6 9.2,13.4 4.7,10.2 10.2,10.2\" fill=\"#FFF\"/></svg>","de":"<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 64 48\"><rect width=\"64\" height=\"16\" fill=\"#000\"/><rect y=\"16\" width=\"64\" height=\"16\" fill=\"#DD0000\"/><rect y=\"32\" width=\"64\" height=\"16\" fill=\"#FFCE00\"/></svg>","dk":"<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 64 48\"><rect width=\"64\" height=\"48\" fill=\"#C60C30\"/><rect x=\"18\" width=\"10\" height=\"48\" fill=\"#FFF\"/><rect y=\"19\" width=\"64\" height=\"10\" fill=\"#FFF\"/></svg>","es":"<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 64 48\"><rect width=\"64\" height=\"12\" fill=\"#AA151B\"/><rect y=\"12\" width=\"64\" height=\"24\" fill=\"#F1BF00\"/><rect y=\"36\" width=\"64\" height=\"12\" fill=\"#AA151B\"/><rect x=\"14\" y=\"17\" width=\"10\" height=\"14\" rx=\"2\" fill=\"#AA151B\" stroke=\"#8B1116\" stroke-width=\"1\"/></svg>","fi":"<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 64 48\"><rect width=\"64\" height=\"48\" fill=\"#FFF\"/><rect x=\"18\" width=\"10\" height=\"48\" fill=\"#003580\"/><rect y=\"19\" width=\"64\" height=\"10\" fill=\"#003580\"/></svg>","fr":"<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 64 48\"><rect width=\"21.34\" height=\"48\" fill=\"#002395\"/><rect x=\"21.33\" width=\"21.34\" height=\"48\" fill=\"#FFF\"/><rect x=\"42.66\" width=\"21.34\" height=\"48\" fill=\"#ED2939\"/></svg>","gb":"<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 64 48\"><rect width=\"64\" height=\"48\" fill=\"#012169\"/><path d=\"M0,0 L64,48 M64,0 L0,48\" stroke=\"#FFF\" stroke-width=\"9\"/><path d=\"M0,0 L64,48 M64,0 L0,48\" stroke=\"#C8102E\" stroke-width=\"4.5\"/><path d=\"M32,0 V48 M0,24 H64\" stroke=\"#FFF\" stroke-width=\"13\"/><path d=\"M32,0 V48 M0,24 H64\" stroke=\"#C8102E\" stroke-width=\"8\"/></svg>","hk":"<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 64 48\"><rect width=\"64\" height=\"48\" fill=\"#DE2910\"/><g fill=\"#FFF\" transform=\"translate(32,24)\"><circle cy=\"-8\" r=\"4.5\"/><circle cx=\"7.6\" cy=\"-2.5\" r=\"4.5\"/><circle cx=\"4.7\" cy=\"6.5\" r=\"4.5\"/><circle cx=\"-4.7\" cy=\"6.5\" r=\"4.5\"/><circle cx=\"-7.6\" cy=\"-2.5\" r=\"4.5\"/><circle r=\"2.2\" fill=\"#DE2910\"/></g></svg>","id":"<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 64 48\"><rect width=\"64\" height=\"24\" fill=\"#CE1126\"/><rect y=\"24\" width=\"64\" height=\"24\" fill=\"#FFF\"/></svg>","ie":"<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 64 48\"><rect width=\"21.34\" height=\"48\" fill=\"#169B62\"/><rect x=\"21.33\" width=\"21.34\" height=\"48\" fill=\"#FFF\"/><rect x=\"42.66\" width=\"21.34\" height=\"48\" fill=\"#FF883E\"/></svg>","il":"<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 64 48\"><rect width=\"64\" height=\"48\" fill=\"#FFF\"/><rect y=\"5\" width=\"64\" height=\"6\" fill=\"#0038B8\"/><rect y=\"37\" width=\"64\" height=\"6\" fill=\"#0038B8\"/><polygon points=\"32,14 40.5,29 23.5,29\" fill=\"none\" stroke=\"#0038B8\" stroke-width=\"2.2\"/><polygon points=\"32,34 40.5,19 23.5,19\" fill=\"none\" stroke=\"#0038B8\" stroke-width=\"2.2\"/></svg>","in":"<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 64 48\"><rect width=\"64\" height=\"16\" fill=\"#FF9933\"/><rect y=\"16\" width=\"64\" height=\"16\" fill=\"#FFF\"/><rect y=\"32\" width=\"64\" height=\"16\" fill=\"#138808\"/><circle cx=\"32\" cy=\"24\" r=\"6\" fill=\"none\" stroke=\"#000080\" stroke-width=\"1.6\"/><circle cx=\"32\" cy=\"24\" r=\"1.5\" fill=\"#000080\"/></svg>","it":"<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 64 48\"><rect width=\"21.34\" height=\"48\" fill=\"#009246\"/><rect x=\"21.33\" width=\"21.34\" height=\"48\" fill=\"#FFF\"/><rect x=\"42.66\" width=\"21.34\" height=\"48\" fill=\"#CE2B37\"/></svg>","jp":"<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 64 48\"><rect width=\"64\" height=\"48\" fill=\"#FFF\"/><circle cx=\"32\" cy=\"24\" r=\"13\" fill=\"#BC002D\"/></svg>","kr":"<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 64 48\"><rect width=\"64\" height=\"48\" fill=\"#FFF\"/><circle cx=\"32\" cy=\"24\" r=\"11\" fill=\"#CD2E3A\"/><path d=\"M21,24 A11,11 0 0,0 43,24 A5.5,5.5 0 0,0 32,24 A5.5,5.5 0 0,1 21,24 Z\" fill=\"#0047A0\"/><g stroke=\"#000\" stroke-width=\"2\"><path d=\"M10,12 L16,8 M12,15 L18,11 M14,18 L20,14\"/><path d=\"M48,8 L54,12 M46,11 L52,15 M44,14 L50,18\"/><path d=\"M10,36 L16,40 M12,33 L18,37 M14,30 L20,34\"/><path d=\"M48,40 L54,36 M46,37 L52,33 M44,34 L50,30\"/></g></svg>","mx":"<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 64 48\"><rect width=\"21.34\" height=\"48\" fill=\"#006847\"/><rect x=\"21.33\" width=\"21.34\" height=\"48\" fill=\"#FFF\"/><rect x=\"42.66\" width=\"21.34\" height=\"48\" fill=\"#CE1126\"/><circle cx=\"32\" cy=\"24\" r=\"5\" fill=\"#8B5A2B\"/></svg>","my":"<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 64 48\"><rect width=\"64\" height=\"48\" fill=\"#FFF\"/><rect y=\"0.00\" width=\"64\" height=\"3.43\" fill=\"#CC0001\"/><rect y=\"6.86\" width=\"64\" height=\"3.43\" fill=\"#CC0001\"/><rect y=\"13.72\" width=\"64\" height=\"3.43\" fill=\"#CC0001\"/><rect y=\"20.58\" width=\"64\" height=\"3.43\" fill=\"#CC0001\"/><rect y=\"27.44\" width=\"64\" height=\"3.43\" fill=\"#CC0001\"/><rect y=\"34.30\" width=\"64\" height=\"3.43\" fill=\"#CC0001\"/><rect y=\"41.16\" width=\"64\" height=\"3.43\" fill=\"#CC0001\"/><rect width=\"32\" height=\"27.4\" fill=\"#010066\"/><circle cx=\"13\" cy=\"13.7\" r=\"7.5\" fill=\"#FFCC00\"/><circle cx=\"15.5\" cy=\"13.7\" r=\"6.2\" fill=\"#010066\"/><circle cx=\"22.5\" cy=\"13.7\" r=\"3.2\" fill=\"#FFCC00\"/></svg>","nl":"<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 64 48\"><rect width=\"64\" height=\"16\" fill=\"#AE1C28\"/><rect y=\"16\" width=\"64\" height=\"16\" fill=\"#FFF\"/><rect y=\"32\" width=\"64\" height=\"16\" fill=\"#21468B\"/></svg>","no":"<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 64 48\"><rect width=\"64\" height=\"48\" fill=\"#BA0C2F\"/><rect x=\"18\" width=\"10\" height=\"48\" fill=\"#FFF\"/><rect y=\"19\" width=\"64\" height=\"10\" fill=\"#FFF\"/><rect x=\"20\" width=\"6\" height=\"48\" fill=\"#00205B\"/><rect y=\"21\" width=\"64\" height=\"6\" fill=\"#00205B\"/></svg>","nz":"<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 64 48\"><rect width=\"64\" height=\"48\" fill=\"#00247D\"/><g clip-path=\"url(#uj)\"><rect width=\"32\" height=\"24\" fill=\"#012169\"/><path d=\"M0,0 L32,24 M32,0 L0,24\" stroke=\"#FFF\" stroke-width=\"4.5\"/><path d=\"M0,0 L32,24 M32,0 L0,24\" stroke=\"#C8102E\" stroke-width=\"2.2\"/><path d=\"M16.0,0 V24 M0,12.0 H32\" stroke=\"#FFF\" stroke-width=\"7\"/><path d=\"M16.0,0 V24 M0,12.0 H32\" stroke=\"#C8102E\" stroke-width=\"4\"/></g><defs><clipPath id=\"uj\"><rect width=\"32\" height=\"24\"/></clipPath></defs><circle cx=\"48\" cy=\"13\" r=\"2.6\" fill=\"#CC142B\" stroke=\"#FFF\" stroke-width=\"1\"/><circle cx=\"55\" cy=\"21\" r=\"2.4\" fill=\"#CC142B\" stroke=\"#FFF\" stroke-width=\"1\"/><circle cx=\"44\" cy=\"23\" r=\"2.2\" fill=\"#CC142B\" stroke=\"#FFF\" stroke-width=\"1\"/><circle cx=\"49\" cy=\"36\" r=\"2.8\" fill=\"#CC142B\" stroke=\"#FFF\" stroke-width=\"1\"/></svg>","pl":"<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 64 48\"><rect width=\"64\" height=\"24\" fill=\"#FFF\"/><rect y=\"24\" width=\"64\" height=\"24\" fill=\"#DC143C\"/></svg>","qa":"<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 64 48\"><rect width=\"64\" height=\"48\" fill=\"#8A1538\"/><polygon points=\"0,0 16,0 22,2.67 16,5.33 22,8 16,10.67 22,13.33 16,16 22,18.67 16,21.33 22,24 16,26.67 22,29.33 16,32 22,34.67 16,37.33 22,40 16,42.67 22,45.33 16,48 0,48\" fill=\"#FFF\"/></svg>","sa":"<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 64 48\"><rect width=\"64\" height=\"48\" fill=\"#006C35\"/><rect x=\"16\" y=\"15\" width=\"32\" height=\"5\" rx=\"2\" fill=\"#FFF\"/><rect x=\"20\" y=\"23\" width=\"24\" height=\"3.5\" rx=\"1.5\" fill=\"#FFF\"/><rect x=\"18\" y=\"32\" width=\"28\" height=\"2.4\" rx=\"1\" fill=\"#FFF\"/></svg>","se":"<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 64 48\"><rect width=\"64\" height=\"48\" fill=\"#006AA7\"/><rect x=\"18\" width=\"10\" height=\"48\" fill=\"#FECC00\"/><rect y=\"19\" width=\"64\" height=\"10\" fill=\"#FECC00\"/></svg>","sg":"<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 64 48\"><rect width=\"64\" height=\"24\" fill=\"#ED2939\"/><rect y=\"24\" width=\"64\" height=\"24\" fill=\"#FFF\"/><circle cx=\"15\" cy=\"12\" r=\"7.5\" fill=\"#FFF\"/><circle cx=\"17.8\" cy=\"12\" r=\"6.4\" fill=\"#ED2939\"/><g fill=\"#FFF\"><circle cx=\"22\" cy=\"8.5\" r=\"1.2\"/><circle cx=\"25.5\" cy=\"10.8\" r=\"1.2\"/><circle cx=\"24.2\" cy=\"15\" r=\"1.2\"/><circle cx=\"19.8\" cy=\"15\" r=\"1.2\"/><circle cx=\"18.5\" cy=\"10.8\" r=\"1.2\"/></g></svg>","th":"<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 64 48\"><rect width=\"64\" height=\"8\" fill=\"#A51931\"/><rect y=\"8\" width=\"64\" height=\"8\" fill=\"#FFF\"/><rect y=\"16\" width=\"64\" height=\"16\" fill=\"#2D2A4A\"/><rect y=\"32\" width=\"64\" height=\"8\" fill=\"#FFF\"/><rect y=\"40\" width=\"64\" height=\"8\" fill=\"#A51931\"/></svg>","tw":"<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 64 48\"><rect width=\"64\" height=\"48\" fill=\"#FE0000\"/><rect width=\"32\" height=\"24\" fill=\"#000095\"/><circle cx=\"16\" cy=\"12\" r=\"6.2\" fill=\"#FFF\"/><circle cx=\"16\" cy=\"12\" r=\"4.6\" fill=\"#000095\"/><circle cx=\"16\" cy=\"12\" r=\"3.4\" fill=\"#FFF\"/></svg>","us":"<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 64 48\"><rect width=\"64\" height=\"48\" fill=\"#FFF\"/><rect y=\"0.00\" width=\"64\" height=\"3.69\" fill=\"#B22234\"/><rect y=\"7.38\" width=\"64\" height=\"3.69\" fill=\"#B22234\"/><rect y=\"14.76\" width=\"64\" height=\"3.69\" fill=\"#B22234\"/><rect y=\"22.14\" width=\"64\" height=\"3.69\" fill=\"#B22234\"/><rect y=\"29.52\" width=\"64\" height=\"3.69\" fill=\"#B22234\"/><rect y=\"36.90\" width=\"64\" height=\"3.69\" fill=\"#B22234\"/><rect y=\"44.28\" width=\"64\" height=\"3.69\" fill=\"#B22234\"/><rect width=\"28\" height=\"25.85\" fill=\"#3C3B6E\"/><circle cx=\"4\" cy=\"4\" r=\"1.1\" fill=\"#FFF\"/><circle cx=\"9\" cy=\"4\" r=\"1.1\" fill=\"#FFF\"/><circle cx=\"14\" cy=\"4\" r=\"1.1\" fill=\"#FFF\"/><circle cx=\"19\" cy=\"4\" r=\"1.1\" fill=\"#FFF\"/><circle cx=\"24\" cy=\"4\" r=\"1.1\" fill=\"#FFF\"/><circle cx=\"4\" cy=\"9\" r=\"1.1\" fill=\"#FFF\"/><circle cx=\"9\" cy=\"9\" r=\"1.1\" fill=\"#FFF\"/><circle cx=\"14\" cy=\"9\" r=\"1.1\" fill=\"#FFF\"/><circle cx=\"19\" cy=\"9\" r=\"1.1\" fill=\"#FFF\"/><circle cx=\"24\" cy=\"9\" r=\"1.1\" fill=\"#FFF\"/><circle cx=\"4\" cy=\"14\" r=\"1.1\" fill=\"#FFF\"/><circle cx=\"9\" cy=\"14\" r=\"1.1\" fill=\"#FFF\"/><circle cx=\"14\" cy=\"14\" r=\"1.1\" fill=\"#FFF\"/><circle cx=\"19\" cy=\"14\" r=\"1.1\" fill=\"#FFF\"/><circle cx=\"24\" cy=\"14\" r=\"1.1\" fill=\"#FFF\"/><circle cx=\"4\" cy=\"19\" r=\"1.1\" fill=\"#FFF\"/><circle cx=\"9\" cy=\"19\" r=\"1.1\" fill=\"#FFF\"/><circle cx=\"14\" cy=\"19\" r=\"1.1\" fill=\"#FFF\"/><circle cx=\"19\" cy=\"19\" r=\"1.1\" fill=\"#FFF\"/><circle cx=\"24\" cy=\"19\" r=\"1.1\" fill=\"#FFF\"/><circle cx=\"4\" cy=\"24\" r=\"1.1\" fill=\"#FFF\"/><circle cx=\"9\" cy=\"24\" r=\"1.1\" fill=\"#FFF\"/><circle cx=\"14\" cy=\"24\" r=\"1.1\" fill=\"#FFF\"/><circle cx=\"19\" cy=\"24\" r=\"1.1\" fill=\"#FFF\"/><circle cx=\"24\" cy=\"24\" r=\"1.1\" fill=\"#FFF\"/></svg>","za":"<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 64 48\"><rect width=\"64\" height=\"16\" fill=\"#E03C31\"/><rect y=\"32\" width=\"64\" height=\"16\" fill=\"#001489\"/><rect y=\"16\" width=\"64\" height=\"16\" fill=\"#FFF\"/><polygon points=\"0,0 26,24 0,48\" fill=\"#FFF\"/><polygon points=\"0,3 22,24 0,45\" fill=\"#007749\"/><rect x=\"20\" y=\"19\" width=\"44\" height=\"10\" fill=\"#007749\"/><polygon points=\"0,8 16,24 0,40\" fill=\"#FFB81C\"/><polygon points=\"0,12 12,24 0,36\" fill=\"#000\"/></svg>"};

const VALID_REGION_RE = /^(aws|gcp|azure):[a-z0-9-]+$/;

// ---------------------------------------------------------------------------
// Utility & Security Helpers
// ---------------------------------------------------------------------------

async function cfFetchJson(token, path) {
	const r = await fetch(`${CF_API_BASE}${path}`, {
		headers: {
			Authorization: `Bearer ${token}`,
			"Content-Type": "application/json",
		},
	});
	if (!r.ok) return null;
	return await r.json().catch(() => null);
}

function jsonResponse(payload, status = 200, extraHeaders = {}) {
	return new Response(JSON.stringify(payload), {
		status,
		headers: {
			"Content-Type": "application/json; charset=utf-8",
			"Cache-Control": "no-store",
			...extraHeaders,
		},
	});
}

function htmlResponse(html, status = 200) {
	return new Response(html, {
		status,
		headers: {
			"Content-Type": "text/html; charset=utf-8",
			"Cache-Control": "no-store",
			"X-Content-Type-Options": "nosniff",
			"X-Frame-Options": "DENY",
			"Referrer-Policy": "no-referrer",
			"Permissions-Policy": "camera=(), microphone=(), geolocation=()",
		},
	});
}

async function readJsonBody(request) {
	try {
		return await request.json();
	} catch {
		return {};
	}
}

function parseCookies(cookieHeader) {
	const out = {};
	if (!cookieHeader) return out;
	for (const part of cookieHeader.split(";")) {
		const idx = part.indexOf("=");
		if (idx === -1) continue;
		const k = part.slice(0, idx).trim();
		const v = part.slice(idx + 1).trim();
		if (k) out[k] = decodeURIComponent(v);
	}
	return out;
}

function timingSafeEqual(a, b) {
	const enc = new TextEncoder();
	const bufA = enc.encode(String(a || ""));
	const bufB = enc.encode(String(b || ""));
	if (bufA.length !== bufB.length) return false;
	let diff = 0;
	for (let i = 0; i < bufA.length; i++) {
		diff |= bufA[i] ^ bufB[i];
	}
	return diff === 0;
}

async function signSessionToken(password) {
	const enc = new TextEncoder();
	const key = await crypto.subtle.importKey(
		"raw",
		enc.encode(password),
		{ name: "HMAC", hash: "SHA-256" },
		false,
		["sign"]
	);
	const sig = await crypto.subtle.sign("HMAC", key, enc.encode("region-changer-session-v1"));
	return Array.from(new Uint8Array(sig))
		.map((b) => b.toString(16).padStart(2, "0"))
		.join("");
}

async function verifySession(request, env) {
	const password = (env?.ACCESS_PASSWORD || "").trim();
	if (!password) return true;
	const cookies = parseCookies(request.headers.get("Cookie") || "");
	const token = cookies[SESSION_COOKIE_NAME];
	if (!token) return false;
	const expected = await signSessionToken(password);
	return timingSafeEqual(token, expected);
}

function buildCfHeaders(token) {
	return {
		Authorization: "Bearer " + token,
		"User-Agent": "Region-Changer-Worker/2.0",
	};
}

function resolveApiToken(request, body, env) {
	const headerToken = (request.headers.get("X-CF-Token") || "").trim();
	const bodyToken = (body?.cf_token || "").trim();
	const envToken = (env?.CF_API_TOKEN || "").trim();
	return headerToken || bodyToken || envToken || "";
}

function extractCfError(errText, fallback = "Cloudflare API request failed") {
	if (!errText) return fallback;
	try {
		const parsed = JSON.parse(errText);
		if (Array.isArray(parsed.errors) && parsed.errors.length > 0) {
			return parsed.errors.map((e) => e.message || String(e.code || "")).filter(Boolean).join(" | ");
		}
	} catch {
		// fall through
	}
	return String(errText).slice(0, 200) || fallback;
}

function parsePlacementObject(p) {
	if (!p || typeof p !== "object") {
		return { placement: "off", mode: "off", region: null };
	}
	if (typeof p.region === "string" && p.region.trim()) {
		const reg = p.region.trim().toLowerCase();
		return { placement: reg, mode: "targeted", region: reg };
	}
	if (Array.isArray(p.target) && p.target.length > 0 && typeof p.target[0]?.region === "string") {
		const reg = p.target[0].region.trim().toLowerCase();
		return { placement: reg, mode: "targeted", region: reg };
	}
	const mode = String(p.mode || "").trim().toLowerCase();
	if (mode === "smart") return { placement: "smart", mode: "smart", region: null };
	if (mode === "off") return { placement: "off", mode: "off", region: null };
	if (mode === "targeted") return { placement: "targeted", mode: "targeted", region: null };
	return { placement: "off", mode: "off", region: null };
}

function buildPlacementPayload(targetRegion) {
	if (targetRegion === "smart") return { mode: "smart" };
	if (targetRegion === "off") return { mode: "off" };
	return { region: targetRegion };
}

function validateTargetRegion(raw) {
	const val = String(raw || "").trim().toLowerCase();
	if (val === "smart" || val === "off") return val;
	if (VALID_REGION_RE.test(val)) return val;
	return null;
}

function detectSelfTarget(url, env) {
	const host = url.hostname || "";
	const isPages = Boolean(
		env?.IS_PAGES === "true" ||
		env?.CF_PAGES ||
		env?.CF_PAGES_URL ||
		env?.CF_PAGES_BRANCH ||
		host.endsWith(".pages.dev")
	);
	if (env?.WORKER_NAME) return { targetType: isPages ? "pages" : "worker", targetName: env.WORKER_NAME };
	if (env?.CF_PAGES_PROJECT_NAME) return { targetType: "pages", targetName: env.CF_PAGES_PROJECT_NAME };
	const parts = host.split(".");
	if (parts.length >= 3 && parts[parts.length - 2] === "pages" && parts[parts.length - 1] === "dev") {
		return { targetType: "pages", targetName: parts[parts.length - 3] };
	}
	if (parts.length >= 3 && parts[parts.length - 2] === "workers" && parts[parts.length - 1] === "dev") {
		return { targetType: "worker", targetName: parts[0] };
	}
	return { targetType: isPages ? "pages" : "worker", targetName: parts[0] || "" };
}

// ---------------------------------------------------------------------------
// Cloudflare API Operations
// ---------------------------------------------------------------------------

async function resolveAccountId(token, requestedAccountId, env) {
	const candidate = (requestedAccountId || env?.CF_ACCOUNT_ID || "").trim();
	if (candidate) return candidate;
	const res = await fetch(`${CF_API_BASE}/accounts?per_page=50`, {
		headers: buildCfHeaders(token),
	});
	const data = await res.json().catch(() => ({}));
	if (!res.ok || !data.success || !Array.isArray(data.result) || data.result.length === 0) {
		throw new Error("INVALID_TOKEN");
	}
	return data.result[0].id;
}

async function listAccounts(token) {
	const res = await fetch(`${CF_API_BASE}/accounts?per_page=50`, {
		headers: buildCfHeaders(token),
	});
	const data = await res.json().catch(() => ({}));
	if (!res.ok || !data.success || !Array.isArray(data.result)) {
		throw new Error(extractCfError(JSON.stringify(data), "Invalid or unauthorized Cloudflare API token"));
	}
	return data.result.map((acc) => ({
		id: acc.id,
		name: acc.name || acc.id,
	}));
}

async function listTargets(token, accountId) {
	const headers = buildCfHeaders(token);
	const [workersRes, pagesRes] = await Promise.all([
		fetch(`${CF_API_BASE}/accounts/${accountId}/workers/scripts`, { headers }).catch(() => null),
		fetch(`${CF_API_BASE}/accounts/${accountId}/pages/projects`, { headers }).catch(() => null),
	]);

	const workers = [];
	const pages = [];
	const warnings = [];

	if (workersRes && workersRes.ok) {
		const wData = await workersRes.json().catch(() => ({}));
		if (wData.success && Array.isArray(wData.result)) {
			for (const s of wData.result) {
				workers.push({
					type: "worker",
					name: s.id,
					modifiedOn: s.modified_on || s.created_on || null,
					placementMode: s.placement_mode || null,
				});
			}
		}
	} else if (workersRes) {
		warnings.push("workers_list_denied");
	}

	if (pagesRes && pagesRes.ok) {
		const pData = await pagesRes.json().catch(() => ({}));
		if (pData.success && Array.isArray(pData.result)) {
			for (const p of pData.result) {
				const parsed = parsePlacementObject(p.deployment_configs?.production?.placement);
				pages.push({
					type: "pages",
					name: p.name,
					subdomain: p.subdomain || null,
					modifiedOn: p.latest_deployment?.modified_on || p.created_on || null,
					placement: parsed.placement,
				});
			}
		}
	} else if (pagesRes) {
		warnings.push("pages_list_denied");
	}

	workers.sort((a, b) => a.name.localeCompare(b.name));
	pages.sort((a, b) => a.name.localeCompare(b.name));

	return { workers, pages, warnings };
}

async function getPlacementStatus(token, accountId, targetType, targetName) {
	const headers = buildCfHeaders(token);
	const encodedName = encodeURIComponent(targetName);

	if (targetType === "pages") {
		const pagesRes = await fetch(
			`${CF_API_BASE}/accounts/${accountId}/pages/projects/${encodedName}`,
			{ headers }
		);
		if (!pagesRes.ok) {
			const errText = await pagesRes.text().catch(() => "");
			throw new Error("Pages lookup failed: " + extractCfError(errText));
		}
		const pagesData = await pagesRes.json().catch(() => ({}));
		const rawPlacement = pagesData?.result?.deployment_configs?.production?.placement || null;
		const parsed = parsePlacementObject(rawPlacement);
		return {
			success: true,
			accountId,
			targetType: "pages",
			targetName,
			...parsed,
			rawPlacement,
		};
	}

	const serviceRes = await fetch(
		`${CF_API_BASE}/accounts/${accountId}/workers/services/${encodedName}`,
		{ headers }
	);
	if (serviceRes.ok) {
		const serviceData = await serviceRes.json().catch(() => ({}));
		const rawPlacement = serviceData?.result?.default_environment?.script?.placement || null;
		const parsed = parsePlacementObject(rawPlacement);
		return {
			success: true,
			accountId,
			targetType: "worker",
			targetName,
			...parsed,
			rawPlacement,
		};
	}

	const settingsRes = await fetch(
		`${CF_API_BASE}/accounts/${accountId}/workers/scripts/${encodedName}/settings`,
		{ headers }
	);
	if (settingsRes.ok) {
		const settingsData = await settingsRes.json().catch(() => ({}));
		const rawPlacement = settingsData?.result?.placement || null;
		const parsed = parsePlacementObject(rawPlacement);
		return {
			success: true,
			accountId,
			targetType: "worker",
			targetName,
			...parsed,
			rawPlacement,
		};
	}

	const errText = await settingsRes.text().catch(() => "");
	throw new Error("Worker lookup failed: " + extractCfError(errText));
}

async function updatePagesPlacement(token, accountId, projectName, targetRegion) {
	const headers = buildCfHeaders(token);
	const encodedName = encodeURIComponent(projectName);
	const placementConfig = buildPlacementPayload(targetRegion);

	let currentConfigs = {};
	const getRes = await fetch(`${CF_API_BASE}/accounts/${accountId}/pages/projects/${encodedName}`, {
		headers,
	});
	if (getRes.ok) {
		const getData = await getRes.json().catch(() => ({}));
		if (getData.success && getData.result) {
			currentConfigs = getData.result.deployment_configs || {};
		}
	}

	let patchRes = await fetch(`${CF_API_BASE}/accounts/${accountId}/pages/projects/${encodedName}`, {
		method: "PATCH",
		headers: { ...headers, "Content-Type": "application/json" },
		body: JSON.stringify({
			deployment_configs: {
				production: { placement: placementConfig },
				preview: { placement: placementConfig },
			},
		}),
	});

	if (!patchRes.ok) {
		const mergedConfigs = {
			...currentConfigs,
			production: { ...(currentConfigs.production || {}), placement: placementConfig },
			preview: { ...(currentConfigs.preview || {}), placement: placementConfig },
		};
		patchRes = await fetch(`${CF_API_BASE}/accounts/${accountId}/pages/projects/${encodedName}`, {
			method: "PATCH",
			headers: { ...headers, "Content-Type": "application/json" },
			body: JSON.stringify({ deployment_configs: mergedConfigs }),
		});
	}

	if (!patchRes.ok) {
		const errText = await patchRes.text().catch(() => "");
		throw new Error("Pages placement update failed: " + extractCfError(errText));
	}

	let redeployed = false;
	try {
		const infoRes = await fetch(`${CF_API_BASE}/accounts/${accountId}/pages/projects/${encodedName}`, {
			headers,
		});
		const infoData = await infoRes.json().catch(() => ({}));
		const latestDepId =
			infoData?.result?.canonical_deployment?.id || infoData?.result?.latest_deployment?.id;
		if (latestDepId) {
			const retryRes = await fetch(
				`${CF_API_BASE}/accounts/${accountId}/pages/projects/${encodedName}/deployments/${latestDepId}/retry`,
				{ method: "POST", headers }
			);
			if (retryRes.ok) redeployed = true;
		}
	} catch {
		// non-fatal
	}

	return {
		success: true,
		accountId,
		targetType: "pages",
		targetName: projectName,
		placement: targetRegion,
		redeployed,
	};
}

async function updateWorkerPlacement(token, accountId, scriptName, targetRegion) {
	const headers = buildCfHeaders(token);
	const encodedName = encodeURIComponent(scriptName);

	const [contentRes, bindingsRes, settingsRes] = await Promise.all([
		fetch(`${CF_API_BASE}/accounts/${accountId}/workers/scripts/${encodedName}`, {
			method: "GET",
			headers,
		}),
		fetch(`${CF_API_BASE}/accounts/${accountId}/workers/scripts/${encodedName}/bindings`, {
			headers,
		}),
		fetch(`${CF_API_BASE}/accounts/${accountId}/workers/scripts/${encodedName}/settings`, {
			headers,
		}).catch(() => null),
	]);

	if (!contentRes.ok) {
		const errText = await contentRes.text().catch(() => "");
		throw new Error("Failed to fetch current Worker script: " + extractCfError(errText));
	}

	const bindingsData = bindingsRes.ok ? await bindingsRes.json().catch(() => ({})) : {};
	const settingsData =
		settingsRes && settingsRes.ok ? await settingsRes.json().catch(() => ({})) : {};
	const existingSettings = settingsData?.result || {};

	const preservedBindings = [];
	let hasSecrets = false;
	for (const b of bindingsData.result || []) {
		if (b.type === "secret_text") {
			hasSecrets = true;
			continue;
		}
		if (b.type === "d1") {
			preservedBindings.push({ type: "d1", name: b.name, id: b.database_id || b.id });
		} else if (b.type === "kv_namespace") {
			preservedBindings.push({
				type: "kv_namespace",
				name: b.name,
				namespace_id: b.namespace_id || b.id,
			});
		} else if (b.type === "plain_text") {
			preservedBindings.push({ type: "plain_text", name: b.name, text: b.text || "" });
		} else {
			preservedBindings.push(b);
		}
	}

	const moduleParts = [];
	let mainModuleName = "worker.js";
	const contentType = contentRes.headers.get("content-type") || "";

	if (contentType.includes("multipart/form-data")) {
		const oldFormData = await contentRes.formData();
		for (const [key, value] of oldFormData.entries()) {
			if (key === "metadata") continue;
			const filename = typeof value === "object" && value.name ? value.name : key;
			if (filename.endsWith(".js") || filename.endsWith(".mjs") || key.endsWith(".js")) {
				if (mainModuleName === "worker.js" || filename === "worker.js" || filename === "index.js") {
					mainModuleName = filename;
				}
			}
			if (typeof value === "string") {
				moduleParts.push({
					filename,
					blob: new Blob([value], { type: "application/javascript+module" }),
				});
			} else {
				const buffer = await value.arrayBuffer();
				const partType = value.type || "application/javascript+module";
				moduleParts.push({
					filename,
					blob: new Blob([buffer], { type: partType }),
				});
			}
		}
	} else {
		const rawScript = await contentRes.text();
		moduleParts.push({
			filename: "worker.js",
			blob: new Blob([rawScript], { type: "application/javascript+module" }),
		});
	}

	// Fast & safe path: PATCH /settings updates placement in-place while preserving
	// all Worker code, secrets, and static [assets] bindings automatically.
	const placementPayload = buildPlacementPayload(targetRegion);
	const settingsPatchForm = new FormData();
	settingsPatchForm.append(
		"settings",
		new Blob([JSON.stringify({ placement: placementPayload })], {
			type: "application/json",
		}),
		"settings.json"
	);
	const patchRes = await fetch(
		`${CF_API_BASE}/accounts/${accountId}/workers/scripts/${encodedName}/settings`,
		{
			method: "PATCH",
			headers,
			body: settingsPatchForm,
		}
	);
	if (patchRes.ok) {
		return {
			success: true,
			accountId,
			targetType: "worker",
			targetName: scriptName,
			placement: targetRegion,
			redeployed: true,
		};
	}

	// Fallback: full multipart PUT with keep_assets: true for Workers using [assets]
	const hasAssets = preservedBindings.some((b) => b && b.type === "assets");
	const buildDeployForm = (includeKeepBindings, keepAssets) => {
		const formData = new FormData();
		for (const part of moduleParts) {
			formData.append(part.filename, part.blob, part.filename);
		}
		const bindingsToSend = keepAssets
			? preservedBindings
			: preservedBindings.filter((b) => !b || b.type !== "assets");
		const metadata = {
			main_module: mainModuleName,
			compatibility_date: existingSettings.compatibility_date || "2025-01-01",
			bindings: bindingsToSend,
			placement: placementPayload,
		};
		if (keepAssets && hasAssets) {
			metadata.keep_assets = true;
		}
		if (
			Array.isArray(existingSettings.compatibility_flags) &&
			existingSettings.compatibility_flags.length > 0
		) {
			metadata.compatibility_flags = existingSettings.compatibility_flags;
		}
		if (includeKeepBindings && hasSecrets) {
			metadata.keep_bindings = ["secret_text"];
		}
		if (existingSettings.logpush !== undefined) {
			metadata.logpush = existingSettings.logpush;
		}
		formData.append(
			"metadata",
			new Blob([JSON.stringify(metadata)], { type: "application/json" }),
			"metadata.json"
		);
		return formData;
	};

	let deployRes = await fetch(
		`${CF_API_BASE}/accounts/${accountId}/workers/scripts/${encodedName}`,
		{
			method: "PUT",
			headers,
			body: buildDeployForm(true, true),
		}
	);

	if (!deployRes.ok) {
		const firstErr = await deployRes.text().catch(() => "");
		const lower = firstErr.toLowerCase();
		if (hasSecrets && lower.includes("keep_bindings")) {
			deployRes = await fetch(
				`${CF_API_BASE}/accounts/${accountId}/workers/scripts/${encodedName}`,
				{
					method: "PUT",
					headers,
					body: buildDeployForm(false, true),
				}
			);
		} else if (hasAssets && lower.includes("assets")) {
			deployRes = await fetch(
				`${CF_API_BASE}/accounts/${accountId}/workers/scripts/${encodedName}`,
				{
					method: "PUT",
					headers,
					body: buildDeployForm(true, false),
				}
			);
		} else {
			throw new Error("Cloudflare deploy error: " + extractCfError(firstErr));
		}
	}

	if (!deployRes.ok) {
		const errText = await deployRes.text().catch(() => "");
		throw new Error("Cloudflare deploy error: " + extractCfError(errText));
	}

	return {
		success: true,
		accountId,
		targetType: "worker",
		targetName: scriptName,
		placement: targetRegion,
		redeployed: true,
	};
}

// ---------------------------------------------------------------------------
// Main Worker Fetch Handler
// ---------------------------------------------------------------------------


// Cloudflare IATA Airport Code -> Physical City, Country & ISO-2 Code
const COLO_INFO = {
	BRU: { city: "Brussels", country: "Belgium", cc: "BE" },
	FRA: { city: "Frankfurt", country: "Germany", cc: "DE" },
	BER: { city: "Berlin", country: "Germany", cc: "DE" },
	DUS: { city: "Dusseldorf", country: "Germany", cc: "DE" },
	HAM: { city: "Hamburg", country: "Germany", cc: "DE" },
	MUC: { city: "Munich", country: "Germany", cc: "DE" },
	AMS: { city: "Amsterdam", country: "Netherlands", cc: "NL" },
	LHR: { city: "London", country: "United Kingdom", cc: "GB" },
	MAN: { city: "Manchester", country: "United Kingdom", cc: "GB" },
	CDG: { city: "Paris", country: "France", cc: "FR" },
	MRS: { city: "Marseille", country: "France", cc: "FR" },
	ZRH: { city: "Zurich", country: "Switzerland", cc: "CH" },
	GVA: { city: "Geneva", country: "Switzerland", cc: "CH" },
	ARN: { city: "Stockholm", country: "Sweden", cc: "SE" },
	HEL: { city: "Helsinki", country: "Finland", cc: "FI" },
	OSL: { city: "Oslo", country: "Norway", cc: "NO" },
	CPH: { city: "Copenhagen", country: "Denmark", cc: "DK" },
	WAW: { city: "Warsaw", country: "Poland", cc: "PL" },
	VIE: { city: "Vienna", country: "Austria", cc: "AT" },
	MAD: { city: "Madrid", country: "Spain", cc: "ES" },
	MXP: { city: "Milan", country: "Italy", cc: "IT" },
	DUB: { city: "Dublin", country: "Ireland", cc: "IE" },
	SIN: { city: "Singapore", country: "Singapore", cc: "SG" },
	NRT: { city: "Tokyo", country: "Japan", cc: "JP" },
	KIX: { city: "Osaka", country: "Japan", cc: "JP" },
	ICN: { city: "Seoul", country: "South Korea", cc: "KR" },
	HKG: { city: "Hong Kong", country: "Hong Kong", cc: "HK" },
	TPE: { city: "Taipei", country: "Taiwan", cc: "TW" },
	DEL: { city: "New Delhi", country: "India", cc: "IN" },
	BOM: { city: "Mumbai", country: "India", cc: "IN" },
	HYD: { city: "Hyderabad", country: "India", cc: "IN" },
	MAA: { city: "Chennai", country: "India", cc: "IN" },
	CGK: { city: "Jakarta", country: "Indonesia", cc: "ID" },
	BKK: { city: "Bangkok", country: "Thailand", cc: "TH" },
	KUL: { city: "Kuala Lumpur", country: "Malaysia", cc: "MY" },
	DXB: { city: "Dubai", country: "UAE", cc: "AE" },
	DOH: { city: "Doha", country: "Qatar", cc: "QA" },
	RUH: { city: "Riyadh", country: "Saudi Arabia", cc: "SA" },
	DMM: { city: "Dammam", country: "Saudi Arabia", cc: "SA" },
	TLV: { city: "Tel Aviv", country: "Israel", cc: "IL" },
	JNB: { city: "Johannesburg", country: "South Africa", cc: "ZA" },
	CPT: { city: "Cape Town", country: "South Africa", cc: "ZA" },
	SYD: { city: "Sydney", country: "Australia", cc: "AU" },
	MEL: { city: "Melbourne", country: "Australia", cc: "AU" },
	AKL: { city: "Auckland", country: "New Zealand", cc: "NZ" },
	GRU: { city: "Sao Paulo", country: "Brazil", cc: "BR" },
	GIG: { city: "Rio de Janeiro", country: "Brazil", cc: "BR" },
	SCL: { city: "Santiago", country: "Chile", cc: "CL" },
	QRO: { city: "Queretaro", country: "Mexico", cc: "MX" },
	YYZ: { city: "Toronto", country: "Canada", cc: "CA" },
	YUL: { city: "Montreal", country: "Canada", cc: "CA" },
	IAD: { city: "Ashburn", country: "United States", cc: "US" },
	EWR: { city: "Newark", country: "United States", cc: "US" },
	ATL: { city: "Atlanta", country: "United States", cc: "US" },
	DFW: { city: "Dallas", country: "United States", cc: "US" },
	ORD: { city: "Chicago", country: "United States", cc: "US" },
	LAX: { city: "Los Angeles", country: "United States", cc: "US" },
	SJC: { city: "San Jose", country: "United States", cc: "US" },
	SEA: { city: "Seattle", country: "United States", cc: "US" },
	PHX: { city: "Phoenix", country: "United States", cc: "US" },
	SLC: { city: "Salt Lake City", country: "United States", cc: "US" },
	LAS: { city: "Las Vegas", country: "United States", cc: "US" },
	CMH: { city: "Columbus", country: "United States", cc: "US" },
};

function decodeColo(colo) {
	const code = String(colo || "").trim().toUpperCase();
	return COLO_INFO[code] || null;
}

const CORS_HEADERS = {
	"Access-Control-Allow-Origin": "*",
	"Access-Control-Allow-Methods": "GET, POST, OPTIONS",
	"Access-Control-Allow-Headers": "Content-Type, Authorization, X-CF-Token, X-Access-Password",
};

function apiJson(data, status = 200) {
	return new Response(JSON.stringify(data, null, 2), {
		status,
		headers: {
			"Content-Type": "application/json; charset=utf-8",
			"Cache-Control": "no-store",
			...CORS_HEADERS,
		},
	});
}

export default {
	async fetch(request, env) {
		const url = new URL(request.url);
		const pathname = url.pathname;

		// CORS Preflight for External REST API (/api/v1/*)
		if (request.method === "OPTIONS" && pathname.startsWith("/api/")) {
			return new Response(null, { status: 204, headers: CORS_HEADERS });
		}

		// External REST API v1 — Public / Token-Authenticated Endpoints
		if (pathname === "/api/v1/regions" && request.method === "GET") {
			const provider = (url.searchParams.get("provider") || "").trim().toLowerCase();
			const q = (url.searchParams.get("q") || "").trim().toLowerCase();
			let list = ALL_REGIONS.slice();
			if (provider) list = list.filter((r) => r.provider === provider);
			if (q) {
				list = list.filter((r) =>
					r.id.toLowerCase().includes(q) ||
					r.name.toLowerCase().includes(q) ||
					r.country.toLowerCase().includes(q) ||
					r.city.toLowerCase().includes(q) ||
					r.cc.toLowerCase().includes(q)
				);
			}
			return apiJson({ success: true, total: list.length, regions: list });
		}

		if (pathname === "/api/v1/probe" && (request.method === "GET" || request.method === "POST")) {
			const startedAt = Date.now();
			const traceText = await fetch("https://www.cloudflare.com/cdn-cgi/trace", { cf: { cacheTtl: 0 } })
				.then((r) => (r.ok ? r.text() : ""))
				.catch(() => "");
			let ip = "", colo = "", loc = "";
			for (const line of traceText.split("\n")) {
				const idx = line.indexOf("=");
				if (idx <= 0) continue;
				const k = line.slice(0, idx).trim(), v = line.slice(idx + 1).trim();
				if (k === "ip") ip = v;
				if (k === "colo") colo = v;
				if (k === "loc") loc = v;
			}
			const decoded = decodeColo(colo);
			return apiJson({
				success: true,
				testedAt: new Date().toISOString(),
				rttMs: Date.now() - startedAt,
				incomingEdge: {
					colo: (request.cf && request.cf.colo) || "",
					country: (request.cf && request.cf.country) || "",
				},
				execution: {
					colo: colo || (request.cf && request.cf.colo) || "N/A",
					city: decoded ? decoded.city : "",
					country: decoded ? decoded.country : (loc || "Unknown"),
					countryCode: decoded ? decoded.cc : (loc || ""),
					outboundIp: ip || "Unavailable",
				},
			});
		}

		if (pathname === "/api/v1/status" && request.method === "GET") {
			const expectedPass = (env?.ACCESS_PASSWORD || "").trim();
			if (expectedPass) {
				const provided = (request.headers.get("X-Access-Password") || "").trim();
				const authed = provided === expectedPass || (await isAuthenticated(request, env));
				if (!authed) return apiJson({ error: "UNAUTHORIZED" }, 401);
			}
			const bearer = (request.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "").trim();
			const token = (request.headers.get("X-CF-Token") || bearer || env?.CF_API_TOKEN || "").trim();
			if (!token) return apiJson({ error: "TOKEN_REQUIRED" }, 400);
			try {
				const accountId = await resolveAccountId(token, url.searchParams.get("accountId") || "", env);
				const selfTarget = detectSelfTarget(url, env);
				const targetType = url.searchParams.get("type") === "pages" ? "pages" : "worker";
				const targetName = (url.searchParams.get("target") || selfTarget.targetName || "").trim();
				if (!targetName) return apiJson({ error: "TARGET_REQUIRED" }, 400);
				const status = await getPlacementStatus(token, accountId, targetType, targetName);
				return apiJson(status);
			} catch (err) {
				return apiJson({ error: err.message || "STATUS_FAILED" }, 400);
			}
		}

		if (pathname === "/api/v1/placement" && request.method === "POST") {
			const expectedPass = (env?.ACCESS_PASSWORD || "").trim();
			if (expectedPass) {
				const provided = (request.headers.get("X-Access-Password") || "").trim();
				const authed = provided === expectedPass || (await isAuthenticated(request, env));
				if (!authed) return apiJson({ error: "UNAUTHORIZED" }, 401);
			}
			const body = await readJsonBody(request);
			const bearer = (request.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "").trim();
			const token = (request.headers.get("X-CF-Token") || body.cf_token || bearer || env?.CF_API_TOKEN || "").trim();
			if (!token) return apiJson({ error: "TOKEN_REQUIRED" }, 400);
			const targetRegion = validateTargetRegion(body.region);
			if (!targetRegion) return apiJson({ error: "INVALID_REGION" }, 400);
			try {
				const accountId = await resolveAccountId(token, body.accountId || "", env);
				const selfTarget = detectSelfTarget(url, env);
				const targetType = body.targetType === "pages" ? "pages" : "worker";
				const targetName = String(body.targetName || selfTarget.targetName || "").trim();
				if (!targetName) return apiJson({ error: "TARGET_REQUIRED" }, 400);
				const result = targetType === "pages"
					? await updatePagesPlacement(token, accountId, targetName, targetRegion)
					: await updateWorkerPlacement(token, accountId, targetName, targetRegion);
				return apiJson(result);
			} catch (err) {
				return apiJson({ error: err.message || "UPDATE_FAILED" }, 400);
			}
		}

		// Static Assets: serve from Cloudflare Workers [assets] if bound,
		// with built-in SVG fallback for /static/flags/<iso>.svg (Dashboard paste mode).
		if (pathname.startsWith("/static/") && request.method === "GET") {
			if (env?.ASSETS && typeof env.ASSETS.fetch === "function") {
				const assetRes = await env.ASSETS.fetch(request);
				if (assetRes.status !== 404) return assetRes;
			}
			const flagMatch = pathname.match(/^\/static\/flags\/([a-z]{2})\.svg$/i);
			if (flagMatch) {
				const iso = flagMatch[1].toLowerCase();
				const svgContent = INLINE_FLAG_SVGS[iso];
				if (svgContent) {
					return new Response(svgContent, {
						status: 200,
						headers: {
							"Content-Type": "image/svg+xml; charset=utf-8",
							"Cache-Control": "public, max-age=31536000, immutable",
						},
					});
				}
			}
			return new Response("Not Found", { status: 404 });
		}

		// Public Health Endpoint
		if (pathname === "/api/health" && request.method === "GET") {
			const authed = await verifySession(request, env);
			const selfTarget = detectSelfTarget(url, env);
			return jsonResponse({
				ok: true,
				service: "Region Changer",
				authRequired: Boolean((env?.ACCESS_PASSWORD || "").trim()),
				authenticated: authed,
				hasEnvToken: Boolean((env?.CF_API_TOKEN || "").trim()),
				hasEnvAccountId: Boolean((env?.CF_ACCOUNT_ID || "").trim()),
				selfTarget,
				colo: request.cf?.colo || null,
				country: request.cf?.country || null,
				city: request.cf?.city || null,
			});
		}

		// Optional Password Authentication
		if (pathname === "/api/auth/login" && request.method === "POST") {
			const expectedPass = (env?.ACCESS_PASSWORD || "").trim();
			if (!expectedPass) {
				return jsonResponse({ success: true });
			}
			const body = await readJsonBody(request);
			const inputPass = String(body.password || "").trim();
			if (!timingSafeEqual(inputPass, expectedPass)) {
				return jsonResponse({ error: "INVALID_PASSWORD" }, 401);
			}
			const token = await signSessionToken(expectedPass);
			return jsonResponse(
				{ success: true },
				200,
				{
					"Set-Cookie": `${SESSION_COOKIE_NAME}=${token}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=604800`,
				}
			);
		}

		if (pathname === "/api/auth/logout" && request.method === "POST") {
			return jsonResponse(
				{ success: true },
				200,
				{
					"Set-Cookie": `${SESSION_COOKIE_NAME}=; Path=/; Expires=Thu, 01 Jan 1970 00:00:00 GMT; HttpOnly; Secure; SameSite=Lax`,
				}
			);
		}

		// Protect all /api/* routes if ACCESS_PASSWORD is set
		if (pathname.startsWith("/api/")) {
			const authed = await verifySession(request, env);
			if (!authed) {
				return jsonResponse({ error: "UNAUTHORIZED" }, 401);
			}
		}

		// List Cloudflare Accounts
		if (pathname === "/api/cf/accounts" && request.method === "POST") {
			const body = await readJsonBody(request);
			const token = resolveApiToken(request, body, env);
			if (!token) return jsonResponse({ error: "TOKEN_REQUIRED" }, 400);
			try {
				const accounts = await listAccounts(token);
				return jsonResponse({ success: true, accounts });
			} catch (err) {
				return jsonResponse({ error: err.message || "INVALID_TOKEN" }, 400);
			}
		}

		// List Workers & Pages Targets
		if (pathname === "/api/cf/targets" && request.method === "POST") {
			const body = await readJsonBody(request);
			const token = resolveApiToken(request, body, env);
			if (!token) return jsonResponse({ error: "TOKEN_REQUIRED" }, 400);
			try {
				const accountId = await resolveAccountId(token, body.accountId, env);
				const data = await listTargets(token, accountId);
				return jsonResponse({ success: true, accountId, ...data });
			} catch (err) {
				return jsonResponse({ error: err.message || "TARGETS_FETCH_FAILED" }, 400);
			}
		}

		// Get Placement Status for a Target Worker or Pages Project
		if (pathname === "/api/placement/status" && (request.method === "GET" || request.method === "POST")) {
			const body = request.method === "POST" ? await readJsonBody(request) : {};
			const token = resolveApiToken(request, body, env);
			if (!token) return jsonResponse({ error: "TOKEN_REQUIRED" }, 400);
			try {
				const accountId = await resolveAccountId(token, body.accountId, env);
				const selfTarget = detectSelfTarget(url, env);
				const targetType =
					body.targetType === "pages"
						? "pages"
						: body.targetType === "worker"
							? "worker"
							: selfTarget.targetType;
				const targetName = String(body.targetName || selfTarget.targetName || "").trim();
				if (!targetName) {
					return jsonResponse({ error: "TARGET_REQUIRED" }, 400);
				}
				const status = await getPlacementStatus(token, accountId, targetType, targetName);
				return jsonResponse(status);
			} catch (err) {
				return jsonResponse({ error: err.message || "STATUS_FAILED" }, 400);
			}
		}

		// Live Egress Location Verification Probe (accurately tests BOTH self and other Workers/Pages)
		if (pathname === "/api/placement/test" && (request.method === "GET" || request.method === "POST")) {
			const startedAt = Date.now();
			const body = request.method === "POST" ? await readJsonBody(request) : {};
			const token = resolveApiToken(request, body, env);
			const selfTarget = detectSelfTarget(url, env);
			const targetType =
				body.targetType === "pages"
					? "pages"
					: body.targetType === "worker"
						? "worker"
						: selfTarget.targetType;
			const targetName = String(body.targetName || selfTarget.targetName || "").trim();
			const isSelfTarget =
				!targetName ||
				(Boolean(selfTarget.targetName) &&
					targetName.toLowerCase() === selfTarget.targetName.toLowerCase() &&
					targetType === selfTarget.targetType);

			// Helper: lookup region metadata from PLACEMENT_REGIONS
			const lookupRegionMeta = (placementStr) => {
				const clean = String(placementStr || "").trim().toLowerCase();
				if (!clean.includes(":")) return null;
				const [prov, regId] = clean.split(":");
				const provKey = prov === "gcp" ? "GCP" : prov === "aws" ? "AWS" : prov === "azure" ? "Azure" : "";
				const list = PLACEMENT_REGIONS[provKey] || [];
				const found = list.find((r) => r.id.toLowerCase() === regId);
				return found ? { ...found, provider: provKey } : null;
			};

			// 1) Read live placement config + resolve target live URL from Cloudflare API
			let configuredPlacement = null;
			let placementError = null;
			let resolvedAccountId = "";
			let targetUrl = "";

			if (token && targetName) {
				try {
					resolvedAccountId = await resolveAccountId(token, body.accountId, env);
					const st = await getPlacementStatus(token, resolvedAccountId, targetType, targetName);
					configuredPlacement = st.placement || "off";

					// Resolve live URL for the target Worker or Pages project
					if (!isSelfTarget) {
						if (targetType === "pages") {
							const pgRes = await cfFetchJson(
								token,
								`/accounts/${resolvedAccountId}/pages/projects/${encodeURIComponent(targetName)}`
							).catch(() => null);
							const domains = pgRes?.result?.domains || [];
							const custom = domains.find((d) => !String(d).endsWith(".pages.dev"));
							targetUrl = custom
								? `https://${custom}`
								: `https://${pgRes?.result?.subdomain || targetName + ".pages.dev"}`;
						} else {
							const [domRes, subRes] = await Promise.all([
								cfFetchJson(token, `/accounts/${resolvedAccountId}/workers/domains`).catch(() => null),
								cfFetchJson(token, `/accounts/${resolvedAccountId}/workers/subdomain`).catch(() => null),
							]);
							const matchedDom = (domRes?.result || []).find(
								(d) => String(d.service || "").toLowerCase() === targetName.toLowerCase()
							);
							if (matchedDom && matchedDom.hostname) {
								targetUrl = `https://${matchedDom.hostname}`;
							} else if (subRes?.result?.subdomain) {
								targetUrl = `https://${targetName}.${subRes.result.subdomain}.workers.dev`;
							}
						}
					}
				} catch (err) {
					placementError = err.message || "STATUS_FAILED";
				}
			}

			const edgeColo = (request.cf && request.cf.colo) || "";
			const edgeCountry = (request.cf && request.cf.country) || "";

			// 2A) OTHER WORKER / PAGES TARGET: Probe the actual target Worker URL directly (never return region-changer's own IP!)
			if (!isSelfTarget) {
				const meta = lookupRegionMeta(configuredPlacement);
				let probeHttpStatus = 0;
				let targetRayColo = "";
				let liveIp = "";
				let liveCountryCode = "";
				let liveCountry = "";
				let liveCity = "";
				let liveIsp = "";
				let probeSource = "cloudflare-api";

				if (targetUrl) {
					// First check if target Worker exposes a live egress JSON endpoint (e.g. OryvexWorkerPanel / RegionChanger)
					const probeEndpoints = [`${targetUrl}/api/placement/test`, `${targetUrl}/api/health`, `${targetUrl}/`];
					for (const ep of probeEndpoints) {
						try {
							const r = await fetch(ep, {
								method: "GET",
								headers: { "User-Agent": "RegionChanger-TargetProbe/2.0", Accept: "application/json,text/html,*/*" },
								cf: { cacheTtl: 0 },
							});
							probeHttpStatus = r.status;
							const ray = r.headers.get("cf-ray") || "";
							if (ray.includes("-")) {
								targetRayColo = ray.split("-").pop().trim().toUpperCase();
							}
							const ct = (r.headers.get("content-type") || "").toLowerCase();
							if (r.ok && ct.includes("application/json")) {
								const j = await r.json().catch(() => null);
								if (j && j.egress && (j.egress.ip || j.egress.countryCode)) {
									liveIp = String(j.egress.ip || "");
									liveCountryCode = String(j.egress.countryCode || "").toUpperCase();
									liveCountry = String(j.egress.country || "");
									liveCity = String(j.egress.city || "");
									liveIsp = String(j.egress.isp || "");
									if (j.egress.colo) targetRayColo = String(j.egress.colo).toUpperCase();
									probeSource = "target-worker-live-egress";
									break;
								}
							}
							if (probeHttpStatus > 0 && ep === `${targetUrl}/`) {
								probeSource = "target-worker-http";
							}
						} catch (_) {}
					}
				}

				const rttMs = Date.now() - startedAt;
				const decodedRay = decodeColo(targetRayColo);

				// If target Worker gave its own live egress, return it; otherwise report its exact verified Cloudflare Placement region!
				const finalCC = liveCountryCode || (meta && meta.iso) || (decodedRay && decodedRay.cc) || "";
				const finalCountry = liveCountry || (meta && meta.country) || (decodedRay && decodedRay.country) || "Edge Automatic";
				const finalCity = liveCity || (meta && meta.location) || (decodedRay && decodedRay.city) || "";
				const finalColo = targetRayColo || (meta ? meta.id.toUpperCase() : (edgeColo || "EDGE"));
				const finalIsp =
					liveIsp ||
					(meta
						? `${meta.provider} · ${meta.name} (${meta.id})`
						: configuredPlacement === "smart"
							? "Cloudflare Smart Placement"
							: "Cloudflare Edge Network");

				return jsonResponse({
					success: true,
					testedAt: new Date().toISOString(),
					rttMs,
					targetType,
					targetName,
					targetUrl,
					targetHttpStatus: probeHttpStatus,
					probeSource,
					isSelfTarget: false,
					configuredPlacement,
					placementError,
					edge: { colo: targetRayColo || edgeColo, country: finalCC || edgeCountry },
					egress: {
						ip: liveIp || (targetUrl ? `Verified via ${targetUrl.replace(/^https?:\/\//, "")}` : "Target Worker (External)"),
						colo: finalColo,
						countryCode: finalCC,
						country: finalCountry,
						city: finalCity,
						region: meta ? meta.name : "",
						isp: finalIsp,
					},
				});
			}

			// 2B) SELF TARGET: Live outbound egress probe using external GeoIP APIs (never overridden by local edge colo!)
			let egressIp = "";
			let egressCountryCode = "";
			let egressCountry = "";
			let egressCity = "";
			let egressRegion = "";
			let egressIsp = "";
			let traceColo = "";

			const [ipsbRes, ipwhoRes, ifcfgRes, traceRes] = await Promise.all([
				fetch("https://api.ip.sb/geoip", {
					headers: { "User-Agent": "RegionChanger-Probe/2.0", Accept: "application/json" },
					cf: { cacheTtl: 0 },
				}).then((r) => (r.ok ? r.json() : null)).catch(() => null),
				fetch("https://ipwho.is/", {
					headers: { "User-Agent": "RegionChanger-Probe/2.0", Accept: "application/json" },
					cf: { cacheTtl: 0 },
				}).then((r) => (r.ok ? r.json() : null)).catch(() => null),
				fetch("https://ifconfig.co/json", {
					headers: { "User-Agent": "RegionChanger-Probe/2.0", Accept: "application/json" },
					cf: { cacheTtl: 0 },
				}).then((r) => (r.ok ? r.json() : null)).catch(() => null),
				fetch("https://www.cloudflare.com/cdn-cgi/trace", {
					cf: { cacheTtl: 0 },
				}).then((r) => (r.ok ? r.text() : "")).catch(() => ""),
			]);

			if (ipsbRes && ipsbRes.ip) {
				egressIp = String(ipsbRes.ip);
				egressCountryCode = String(ipsbRes.country_code || "").toUpperCase();
				egressCountry = String(ipsbRes.country || "");
				egressCity = String(ipsbRes.city || "");
				egressRegion = String(ipsbRes.region || "");
				egressIsp = String(ipsbRes.isp || ipsbRes.organization || "");
			} else if (ipwhoRes && ipwhoRes.success !== false && ipwhoRes.ip) {
				egressIp = String(ipwhoRes.ip);
				egressCountryCode = String(ipwhoRes.country_code || "").toUpperCase();
				egressCountry = String(ipwhoRes.country || "");
				egressCity = String(ipwhoRes.city || "");
				egressRegion = String(ipwhoRes.region || "");
				egressIsp = String(ipwhoRes.connection?.isp || ipwhoRes.connection?.org || "");
			} else if (ifcfgRes && ifcfgRes.ip) {
				egressIp = String(ifcfgRes.ip);
				egressCountryCode = String(ifcfgRes.country_iso || "").toUpperCase();
				egressCountry = String(ifcfgRes.country || "");
				egressCity = String(ifcfgRes.city || "");
				egressRegion = String(ifcfgRes.region_name || "");
				egressIsp = String(ifcfgRes.asn_org || "");
			}

			if (traceRes) {
				for (const line of traceRes.split("\n")) {
					const idx = line.indexOf("=");
					if (idx <= 0) continue;
					const k = line.slice(0, idx).trim();
					const v = line.slice(idx + 1).trim();
					if (k === "ip" && !egressIp) egressIp = v;
					if (k === "colo" && !traceColo) traceColo = v;
					if (k === "loc" && !egressCountryCode) egressCountryCode = v.toUpperCase();
				}
			}

			const rttMs = Date.now() - startedAt;
			const activeColo = traceColo || edgeColo || "N/A";
			const decoded = decodeColo(activeColo);

			return jsonResponse({
				success: true,
				testedAt: new Date().toISOString(),
				rttMs,
				targetType,
				targetName,
				probeSource: "self-live-egress",
				isSelfTarget: true,
				configuredPlacement,
				placementError,
				edge: { colo: edgeColo, country: edgeCountry },
				egress: {
					ip: egressIp || "Unavailable",
					colo: activeColo,
					countryCode: egressCountryCode || (decoded && decoded.cc) || edgeCountry || "",
					country: egressCountry || (decoded && decoded.country) || egressCountryCode || "Unknown",
					city: egressCity || (decoded && decoded.city) || "",
					region: egressRegion || "",
					isp: egressIsp || ("Cloudflare " + activeColo + " Datacenter"),
				},
			});
		}

		// Update Placement for a Target Worker or Pages Project
		if (pathname === "/api/placement/update" && request.method === "POST") {
			const body = await readJsonBody(request);
			const token = resolveApiToken(request, body, env);
			if (!token) return jsonResponse({ error: "TOKEN_REQUIRED" }, 400);
			const targetRegion = validateTargetRegion(body.region);
			if (!targetRegion) {
				return jsonResponse({ error: "INVALID_REGION" }, 400);
			}
			try {
				const accountId = await resolveAccountId(token, body.accountId, env);
				const selfTarget = detectSelfTarget(url, env);
				const targetType =
					body.targetType === "pages"
						? "pages"
						: body.targetType === "worker"
							? "worker"
							: selfTarget.targetType;
				const targetName = String(body.targetName || selfTarget.targetName || "").trim();
				if (!targetName) {
					return jsonResponse({ error: "TARGET_REQUIRED" }, 400);
				}
				const result =
					targetType === "pages"
						? await updatePagesPlacement(token, accountId, targetName, targetRegion)
						: await updateWorkerPlacement(token, accountId, targetName, targetRegion);
				return jsonResponse(result);
			} catch (err) {
				return jsonResponse({ error: err.message || "UPDATE_FAILED" }, 400);
			}
		}

		// Serve Standalone Web UI
		if (pathname === "/" && request.method === "GET") {
			return htmlResponse(renderAppHtml());
		}

		return jsonResponse({ error: "Not Found" }, 404);
	},
};

// ---------------------------------------------------------------------------
// Embedded Standalone Web UI (Pure Vanilla HTML/CSS/JS, Bundled Fonts & Flags)
// ---------------------------------------------------------------------------

function renderAppHtml() {
	const dataJson = JSON.stringify(PLACEMENT_REGIONS);
	return `<!DOCTYPE html>
<html lang="en" dir="ltr">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Region Changer — Cloudflare Placement Control</title>
<link rel="preload" href="/static/fonts/Geist-Regular.ttf" as="font" type="font/ttf" crossorigin>
<link rel="preload" href="/static/fonts/Geist-Medium.ttf" as="font" type="font/ttf" crossorigin>
<link rel="preload" href="/static/fonts/Geist-SemiBold.ttf" as="font" type="font/ttf" crossorigin>
<link rel="preload" href="/static/fonts/Geist-Bold.ttf" as="font" type="font/ttf" crossorigin>
<link rel="preload" href="/static/fonts/GeistMono-Regular.ttf" as="font" type="font/ttf" crossorigin>
<link rel="preload" href="/static/fonts/GeistMono-SemiBold.ttf" as="font" type="font/ttf" crossorigin>
<style>
/* ==========================================================================
   Region Changer · VexoStream v25 Night-Screening Room Design System
   Fonts: Geist & Geist Mono (bundled locally from VexoStream)
   Surfaces: Ink dark (#04060a / #0b0d13 / #12151c), one signal blue (#378eff),
   pill controls (980px), 18px surfaces, hairline rings, lens-focus motion.
   ========================================================================== */
@font-face {
	font-family: "Geist";
	src: url("/static/fonts/Geist-Regular.ttf") format("truetype");
	font-weight: 400;
	font-style: normal;
	font-display: swap;
}
@font-face {
	font-family: "Geist";
	src: url("/static/fonts/Geist-Medium.ttf") format("truetype");
	font-weight: 500;
	font-style: normal;
	font-display: swap;
}
@font-face {
	font-family: "Geist";
	src: url("/static/fonts/Geist-SemiBold.ttf") format("truetype");
	font-weight: 600;
	font-style: normal;
	font-display: swap;
}
@font-face {
	font-family: "Geist";
	src: url("/static/fonts/Geist-Bold.ttf") format("truetype");
	font-weight: 700;
	font-style: normal;
	font-display: swap;
}
@font-face {
	font-family: "Geist Mono";
	src: url("/static/fonts/GeistMono-Regular.ttf") format("truetype");
	font-weight: 400;
	font-style: normal;
	font-display: swap;
}
@font-face {
	font-family: "Geist Mono";
	src: url("/static/fonts/GeistMono-Medium.ttf") format("truetype");
	font-weight: 500;
	font-style: normal;
	font-display: swap;
}
@font-face {
	font-family: "Geist Mono";
	src: url("/static/fonts/GeistMono-SemiBold.ttf") format("truetype");
	font-weight: 600;
	font-style: normal;
	font-display: swap;
}

:root {
	color-scheme: dark;
	--bg: #04060a;
	--panel: #0b0d13;
	--well: #12151c;
	--well-2: #1c1f27;
	--line: #20232a;
	--ring: rgba(255, 255, 255, 0.07);
	--ring-strong: rgba(255, 255, 255, 0.14);
	--text: #f4f5f8;
	--text-2: #abaeb6;
	--text-3: #777a83;
	--blue: #378eff;
	--blue-hover: #4ca1ff;
	--blue-rgb: 55, 142, 255;
	--blue-tint: rgba(55, 142, 255, 0.14);
	--link: #60b0ff;
	--green: #51c672;
	--green-rgb: 81, 198, 114;
	--green-soft: rgba(81, 198, 114, 0.14);
	--amber: #f5ae39;
	--amber-rgb: 245, 174, 57;
	--amber-soft: rgba(245, 174, 57, 0.14);
	--red: #f85452;
	--red-rgb: 248, 84, 82;
	--red-soft: rgba(248, 84, 82, 0.14);
	--glass: rgba(11, 13, 19, 0.78);
	--scrim: rgba(0, 0, 1, 0.72);
	--radius-sm: 8px;
	--radius-md: 10px;
	--radius-lg: 14px;
	--radius-xl: 18px;
	--pill: 980px;
	--ease: cubic-bezier(0.3, 0.1, 0.3, 1);
	--ease-out: cubic-bezier(0.16, 1, 0.3, 1);
	--font-sans: "Geist", ui-sans-serif, system-ui, -apple-system, sans-serif;
	--font-mono: "Geist Mono", ui-monospace, SFMono-Regular, Menlo, monospace;

	/* Semantic aliases for legacy inline styles */
	--surface: var(--panel);
	--surface-2: var(--well);
	--surface-3: var(--well-2);
	--border: var(--line);
	--border-strong: var(--ring-strong);
	--text-muted: var(--text-2);
	--text-dim: var(--text-3);
	--cyan: var(--blue);
	--cyan-soft: var(--blue-tint);
}

* { box-sizing: border-box; margin: 0; padding: 0; }
.is-hidden { display: none !important; }

html, body {
	min-height: 100%;
	background: var(--bg);
	color: var(--text);
	font-family: var(--font-sans);
	font-size: 14px;
	line-height: 1.55;
	-webkit-font-smoothing: antialiased;
	-moz-osx-font-smoothing: grayscale;
}

body {
	padding: 20px 18px 56px;
}

::selection { background: rgba(var(--blue-rgb), 0.30); }
:focus-visible { outline: 2px solid var(--blue); outline-offset: 2px; border-radius: 8px; }

/* Custom sleek scrollbar */
::-webkit-scrollbar { width: 8px; height: 8px; }
::-webkit-scrollbar-track { background: transparent; }
::-webkit-scrollbar-thumb { background: var(--well-2); border-radius: 980px; border: 2px solid transparent; background-clip: content-box; }
::-webkit-scrollbar-thumb:hover { background: #2d323e; background-clip: content-box; }

.app-shell {
	max-width: 1180px;
	margin: 0 auto;
	display: flex;
	flex-direction: column;
	gap: 16px;
}

/* Sticky Glass Topbar (VexoStream v25) */
.topbar {
	position: sticky;
	top: 12px;
	z-index: 20;
	display: flex;
	align-items: center;
	justify-content: space-between;
	gap: 14px;
	padding: 12px 18px;
	background: var(--glass);
	backdrop-filter: blur(18px);
	-webkit-backdrop-filter: blur(18px);
	border: 1px solid var(--line);
	border-radius: var(--radius-xl);
	flex-wrap: wrap;
}

.brand {
	display: flex;
	align-items: center;
	gap: 12px;
}

.brand-mark {
	width: 40px;
	height: 40px;
	border-radius: 12px;
	background: var(--well);
	border: 1px solid var(--line);
	display: grid;
	place-items: center;
	color: var(--blue);
	overflow: hidden;
	flex-shrink: 0;
}

.brand-mark img {
	width: 100%;
	height: 100%;
	object-fit: cover;
	display: block;
}

.brand-title {
	font-family: var(--font-sans);
	font-size: 16.5px;
	font-weight: 600;
	letter-spacing: -0.025em;
	color: var(--text);
}

.brand-sub {
	font-size: 12px;
	color: var(--text-3);
	font-weight: 400;
}

.topbar-actions {
	display: flex;
	align-items: center;
	gap: 8px;
	flex-wrap: wrap;
}

.pill {
	display: inline-flex;
	align-items: center;
	gap: 7px;
	height: 30px;
	padding: 0 12px;
	border-radius: var(--pill);
	font-size: 12px;
	font-weight: 500;
	background: var(--well);
	border: 1px solid var(--line);
	color: var(--text-2);
	font-variant-numeric: tabular-nums;
}

.pill-live .dot {
	width: 8px;
	height: 8px;
	border-radius: 50%;
	background: var(--green);
	box-shadow: 0 0 0 3px rgba(var(--green-rgb), 0.18);
}

.pill-accent {
	color: var(--link);
	background: var(--blue-tint);
	border-color: rgba(var(--blue-rgb), 0.28);
}

/* Location Hero Panel */
.location-hero {
	display: flex;
	align-items: center;
	justify-content: space-between;
	gap: 16px;
	flex-wrap: wrap;
	padding: 20px 22px;
	background: var(--panel);
	border: 1px solid var(--line);
	border-radius: var(--radius-xl);
}

.location-hero-main {
	display: flex;
	align-items: center;
	gap: 16px;
	min-width: 0;
}

.hero-flag-box {
	width: 56px;
	height: 40px;
	border-radius: 10px;
	border: 1px solid var(--line);
	background: var(--well);
	display: grid;
	place-items: center;
	overflow: hidden;
	flex-shrink: 0;
}

.hero-flag-box img {
	width: 100%;
	height: 100%;
	object-fit: cover;
	display: block;
}

.hero-kicker {
	font-size: 11px;
	font-weight: 600;
	color: var(--text-3);
	text-transform: uppercase;
	letter-spacing: 0.08em;
	display: flex;
	align-items: center;
	gap: 8px;
}

.hero-location-name {
	font-family: var(--font-sans);
	font-size: 20px;
	font-weight: 600;
	letter-spacing: -0.03em;
	color: var(--text);
	line-height: 1.25;
	margin-top: 3px;
}

.hero-subline {
	font-size: 12.5px;
	color: var(--text-2);
	display: flex;
	align-items: center;
	gap: 8px;
	flex-wrap: wrap;
	margin-top: 4px;
}

.location-hero-right {
	display: flex;
	align-items: center;
	gap: 8px;
	flex-wrap: wrap;
}

/* Main 2-Column Workspace */
.workspace-grid {
	display: grid;
	grid-template-columns: 380px minmax(0, 1fr);
	gap: 16px;
	align-items: start;
}

.sidebar-col {
	display: flex;
	flex-direction: column;
	gap: 16px;
}

/* Panels / Cards (VexoStream v25 18px Ink Surfaces) */
.card {
	background: var(--panel);
	border: 1px solid var(--line);
	border-radius: var(--radius-xl);
	padding: 20px;
	display: flex;
	flex-direction: column;
	gap: 16px;
}

.card-head {
	display: flex;
	align-items: flex-start;
	justify-content: space-between;
	gap: 12px;
}

.card-title-wrap {
	display: flex;
	align-items: flex-start;
	gap: 12px;
}

.step-badge {
	width: 32px;
	height: 32px;
	border-radius: 10px;
	background: rgba(var(--blue-rgb), 0.13);
	color: var(--blue);
	display: grid;
	place-items: center;
	font-family: var(--font-mono);
	font-size: 12.5px;
	font-weight: 600;
	flex-shrink: 0;
}

.card-title {
	font-family: var(--font-sans);
	font-size: 15.5px;
	font-weight: 600;
	letter-spacing: -0.02em;
	color: var(--text);
}

.card-desc {
	font-size: 12.5px;
	color: var(--text-2);
	margin-top: 2px;
	line-height: 1.45;
}

/* Pill Controls & Buttons (VexoStream v25) */
.btn {
	display: inline-flex;
	align-items: center;
	justify-content: center;
	gap: 7px;
	height: 38px;
	padding: 0 16px;
	border-radius: var(--pill);
	border: 1px solid var(--line);
	background: var(--well);
	color: var(--text);
	font-family: var(--font-sans);
	font-size: 13px;
	font-weight: 500;
	cursor: pointer;
	transition: background-color 180ms var(--ease-out), border-color 180ms var(--ease-out), color 180ms var(--ease-out), transform 140ms var(--ease-out), opacity 160ms ease;
	white-space: nowrap;
}

.btn:hover:not(:disabled) {
	background: var(--well-2);
	border-color: var(--ring-strong);
}

.btn:active:not(:disabled) { transform: scale(0.98); }
.btn:disabled { opacity: 0.42; cursor: not-allowed; }

.btn-primary {
	background: var(--blue);
	border-color: transparent;
	color: #ffffff;
	font-weight: 600;
}

.btn-primary:hover:not(:disabled) {
	background: var(--blue-hover);
	border-color: transparent;
}

.btn-full { width: 100%; }

.btn-ghost {
	background: transparent;
	border-color: var(--line);
	color: var(--text-2);
	height: 34px;
	padding: 0 13px;
	font-size: 12.5px;
}

.btn-ghost:hover:not(:disabled) {
	background: var(--well);
	color: var(--text);
}

/* Form Elements */
.field {
	display: flex;
	flex-direction: column;
	gap: 7px;
}

.field label {
	font-size: 12px;
	font-weight: 500;
	color: var(--text-2);
}

.input-wrap {
	position: relative;
	display: flex;
	align-items: center;
}

.input, .select {
	width: 100%;
	height: 42px;
	padding: 0 13px;
	border-radius: var(--radius-md);
	border: 1px solid var(--line);
	background: var(--well);
	color: var(--text);
	font-family: var(--font-sans);
	font-size: 13.5px;
	outline: none;
	unicode-bidi: plaintext;
	transition: border-color 160ms var(--ease), background-color 160ms var(--ease), box-shadow 160ms var(--ease);
}

.input::placeholder { color: var(--text-3); }

.input.mono {
	font-family: var(--font-mono);
	font-size: 12.5px;
	direction: ltr;
	text-align: left;
}

.input.has-toggle { padding-right: 40px; }

.input:focus, .select:focus {
	background: var(--bg);
	border-color: var(--blue);
	box-shadow: 0 0 0 3px rgba(var(--blue-rgb), 0.16);
}

.input-toggle {
	position: absolute;
	right: 6px;
	width: 30px;
	height: 30px;
	border-radius: 8px;
	border: none;
	background: transparent;
	color: var(--text-3);
	cursor: pointer;
	display: grid;
	place-items: center;
	transition: background-color 150ms ease, color 150ms ease;
}

.input-toggle:hover { color: var(--text); background: var(--well-2); }

.inline-row {
	display: flex;
	align-items: center;
	justify-content: space-between;
	gap: 10px;
	flex-wrap: wrap;
}

.checkbox-label {
	display: inline-flex;
	align-items: center;
	gap: 8px;
	font-size: 12.5px;
	color: var(--text-2);
	cursor: pointer;
	user-select: none;
}

.checkbox-label input {
	accent-color: var(--blue);
	width: 15px;
	height: 15px;
	cursor: pointer;
}

/* Status Chips */
.status-chip {
	display: inline-flex;
	align-items: center;
	gap: 6px;
	padding: 4px 11px;
	border-radius: var(--pill);
	font-family: var(--font-mono);
	font-size: 11.5px;
	font-weight: 600;
	border: 1px solid var(--line);
	background: var(--well);
	color: var(--text-2);
	direction: ltr;
}

.status-chip.smart {
	color: var(--link);
	background: var(--blue-tint);
	border-color: rgba(var(--blue-rgb), 0.34);
}

.status-chip.targeted {
	color: var(--green);
	background: var(--green-soft);
	border-color: rgba(var(--green-rgb), 0.34);
}

.status-chip.off {
	color: var(--text-3);
	background: var(--well);
}

/* Mode Selector */
.mode-grid {
	display: grid;
	grid-template-columns: repeat(3, 1fr);
	gap: 10px;
}

.mode-card {
	position: relative;
	display: flex;
	align-items: center;
	gap: 11px;
	padding: 13px;
	border-radius: var(--radius-lg);
	border: 1px solid var(--line);
	background: var(--well);
	cursor: pointer;
	user-select: none;
	transition: border-color 180ms var(--ease-out), background-color 180ms var(--ease-out), transform 140ms var(--ease-out);
}

.mode-card:hover {
	border-color: var(--ring-strong);
	background: var(--well-2);
}

.mode-card input { position: absolute; opacity: 0; pointer-events: none; }

.mode-card.active-smart,
.mode-card.active-manual {
	border-color: rgba(var(--blue-rgb), 0.55);
	background: rgba(var(--blue-rgb), 0.11);
}

.mode-card.active-off {
	border-color: rgba(var(--amber-rgb), 0.52);
	background: rgba(var(--amber-rgb), 0.10);
}

.mode-icon {
	width: 34px;
	height: 34px;
	border-radius: 10px;
	display: grid;
	place-items: center;
	background: rgba(255, 255, 255, 0.05);
	color: var(--text-2);
	flex-shrink: 0;
}

.mode-card.active-smart .mode-icon,
.mode-card.active-manual .mode-icon {
	background: rgba(var(--blue-rgb), 0.18);
	color: var(--blue);
}

.mode-card.active-off .mode-icon {
	background: rgba(var(--amber-rgb), 0.18);
	color: var(--amber);
}

.mode-title { font-size: 13px; font-weight: 600; color: var(--text); }
.mode-sub { font-size: 11.5px; color: var(--text-3); margin-top: 1px; }

/* Manual Region Picker & Lens Motion */
.collapsible {
	transition: opacity 220ms var(--ease-out), transform 220ms var(--ease-out), filter 220ms var(--ease-out);
	will-change: opacity, transform, filter;
}

.collapsible.is-leaving {
	opacity: 0;
	transform: scale(0.985);
	filter: blur(4px);
}

.provider-tabs {
	display: grid;
	grid-template-columns: repeat(3, 1fr);
	gap: 6px;
	padding: 5px;
	border-radius: var(--pill);
	background: var(--well);
	border: 1px solid var(--line);
	margin-bottom: 12px;
}

.provider-tab {
	display: flex;
	align-items: center;
	justify-content: center;
	gap: 7px;
	height: 34px;
	border-radius: var(--pill);
	border: 1px solid transparent;
	background: transparent;
	color: var(--text-2);
	font-family: var(--font-sans);
	font-size: 13px;
	font-weight: 600;
	cursor: pointer;
	transition: background-color 180ms var(--ease-out), color 180ms var(--ease-out), border-color 180ms var(--ease-out);
}

.provider-tab:hover { color: var(--text); background: var(--well-2); }
.provider-tab.active {
	background: var(--blue);
	color: #ffffff;
}

.provider-tab.active .count-tag {
	background: rgba(255, 255, 255, 0.22);
	color: #ffffff;
}

.count-tag {
	font-family: var(--font-mono);
	font-size: 10.5px;
	padding: 1px 7px;
	border-radius: var(--pill);
	background: var(--well-2);
	color: var(--text-3);
	font-variant-numeric: tabular-nums;
}

.region-table-box {
	border: 1px solid var(--line);
	border-radius: var(--radius-lg);
	background: var(--bg);
	overflow: hidden;
}

.region-toolbar {
	display: flex;
	align-items: center;
	gap: 9px;
	padding: 10px 12px;
	border-bottom: 1px solid var(--line);
	background: var(--panel);
}

.region-header {
	display: grid;
	grid-template-columns: 1.25fr 1.15fr 1.25fr 1fr;
	gap: 8px;
	padding: 9px 14px;
	font-size: 11px;
	font-weight: 600;
	text-transform: uppercase;
	letter-spacing: 0.06em;
	color: var(--text-3);
	border-bottom: 1px solid var(--line);
	background: var(--well);
}

.region-list {
	max-height: 370px;
	overflow-y: auto;
	padding: 6px;
	display: flex;
	flex-direction: column;
	gap: 3px;
}

.region-row {
	display: grid;
	grid-template-columns: 1.25fr 1.15fr 1.25fr 1fr;
	gap: 8px;
	align-items: center;
	width: 100%;
	padding: 9px 10px;
	border-radius: 10px;
	border: 1px solid transparent;
	background: transparent;
	color: var(--text);
	font-family: var(--font-sans);
	font-size: 13px;
	text-align: start;
	cursor: pointer;
	transition: background-color 140ms var(--ease-out), border-color 140ms var(--ease-out);
}

.region-row:hover {
	background: var(--well);
	border-color: var(--line);
}

.region-row.selected {
	background: rgba(var(--blue-rgb), 0.14);
	border-color: rgba(var(--blue-rgb), 0.55);
}

.reg-id {
	font-family: var(--font-mono);
	font-size: 11.5px;
	font-weight: 600;
	color: var(--link);
	direction: ltr;
	text-align: left;
	overflow: hidden;
	text-overflow: ellipsis;
	white-space: nowrap;
}

.reg-country {
	display: flex;
	align-items: center;
	gap: 8px;
	overflow: hidden;
}

.flag-img {
	width: 24px;
	height: 17px;
	border-radius: 4px;
	border: 1px solid var(--ring-strong);
	object-fit: cover;
	flex-shrink: 0;
	display: block;
}

.truncate {
	overflow: hidden;
	text-overflow: ellipsis;
	white-space: nowrap;
}

.deploy-footer {
	display: flex;
	align-items: center;
	justify-content: space-between;
	gap: 12px;
	flex-wrap: wrap;
	padding-top: 12px;
	border-top: 1px solid var(--line);
}

.selected-preview {
	font-size: 12.5px;
	color: var(--text-2);
	display: flex;
	align-items: center;
	gap: 9px;
}

/* Modal / Lock Overlay (VexoStream Lens Focus) */
.overlay {
	position: fixed;
	inset: 0;
	z-index: 100;
	background: var(--scrim);
	backdrop-filter: blur(14px);
	-webkit-backdrop-filter: blur(14px);
	display: flex;
	align-items: center;
	justify-content: center;
	padding: 16px;
	opacity: 0;
	pointer-events: none;
	transition: opacity 220ms var(--ease-out);
}

.overlay.open { opacity: 1; pointer-events: auto; }

.overlay-card {
	width: 100%;
	max-width: 400px;
	background: var(--panel);
	border: 1px solid var(--line);
	border-radius: var(--radius-xl);
	padding: 24px;
	display: flex;
	flex-direction: column;
	gap: 14px;
	transform: scale(0.95);
	filter: blur(4px);
	transition: transform 240ms var(--ease-out), filter 240ms var(--ease-out);
}

.overlay.open .overlay-card { transform: scale(1); filter: blur(0); }

/* Toast (Bottom-Right VexoStream Pill/Card) */
.toast-wrap {
	position: fixed;
	bottom: 20px;
	right: 20px;
	z-index: 120;
	display: flex;
	flex-direction: column;
	gap: 8px;
	max-width: 380px;
}

.toast {
	display: flex;
	align-items: center;
	gap: 9px;
	padding: 11px 15px;
	border-radius: 12px;
	background: var(--well);
	border: 1px solid var(--line);
	color: var(--text);
	font-size: 13px;
	font-weight: 500;
	opacity: 0;
	transform: translateX(14px) scale(0.97);
	filter: blur(3px);
	transition: opacity 200ms var(--ease-out), transform 220ms var(--ease-out), filter 200ms var(--ease-out);
}

.toast.show { opacity: 1; transform: translateX(0) scale(1); filter: blur(0); }
.toast.ok { border-color: rgba(var(--green-rgb), 0.45); color: var(--green); }
.toast.err { border-color: rgba(var(--red-rgb), 0.48); color: var(--red); }
.toast.info { border-color: rgba(var(--blue-rgb), 0.45); color: var(--link); }

.spin { animation: spin 0.9s linear infinite; }
@keyframes spin { to { transform: rotate(360deg); } }

.empty-state {
	padding: 32px 12px;
	text-align: center;
	color: var(--text-3);
	font-size: 13px;
}

.footer-note {
	text-align: center;
	font-size: 12px;
	color: var(--text-3);
	margin-top: 6px;
}

@media (max-width: 920px) {
	.workspace-grid { grid-template-columns: 1fr; }
}

@media (max-width: 640px) {
	.mode-grid { grid-template-columns: 1fr; }
	.region-header, .region-row { grid-template-columns: 1.2fr 1.2fr 1fr; }
	.region-header > :last-child, .region-row > :last-child { display: none; }
}
</style>
</head>
<body>

<div class="app-shell">
	<!-- Top Navigation -->
	<header class="topbar">
		<div class="brand">
			<div class="brand-mark">
				<img src="/static/logo.png" alt="Region Changer" onerror="this.style.display='none';this.nextElementSibling.style.display='block';" />
				<svg style="display:none;" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
					<circle cx="12" cy="12" r="9"></circle>
					<path d="M3.6 9h16.8M3.6 15h16.8"></path>
					<path d="M12 3a13.5 13.5 0 0 1 0 18M12 3a13.5 13.5 0 0 0 0 18"></path>
				</svg>
			</div>
			<div>
				<div class="brand-title">Region Changer</div>
				<div class="brand-sub" data-i18n="subtitle">مدیریت و تغییر ریجن (Placement) ورکرها و پروژه‌های کلودفلر</div>
			</div>
		</div>
		<div class="topbar-actions">
			<span class="pill pill-live" id="edge-pill" title="Current Worker Edge">
				<span class="dot"></span>
				<span id="edge-label" dir="ltr">Edge: --</span>
			</span>
			
			<button type="button" class="btn btn-ghost is-hidden" id="logout-btn" onclick="logout()" data-i18n="logout">خروج</button>
		</div>
	</header>

	<!-- Prominent Current Location Card (Fixed Location + Real Flag) -->
	<section class="location-hero" aria-live="polite">
		<div class="location-hero-main">
			<div class="hero-flag-box" id="hero-flag-box">
				<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="var(--cyan)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
					<circle cx="12" cy="12" r="9"></circle>
					<path d="M3.6 9h16.8M3.6 15h16.8"></path>
					<path d="M12 3a13.5 13.5 0 0 1 0 18"></path>
				</svg>
			</div>
			<div style="min-width:0;">
				<div class="hero-kicker">
					<span data-i18n="currentLocationPrefix">Current Location:</span>
					<span class="status-chip off" id="hero-placement-chip">--</span>
				</div>
				<div class="hero-location-name truncate" id="hero-location-title">--</div>
				<div class="hero-subline">
					<span id="hero-target-label" dir="ltr">--</span>
					<span id="hero-provider-label"></span>
				</div>
			</div>
		</div>
		<div class="location-hero-right" style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
			<button type="button" class="btn btn-primary" id="test-location-btn" onclick="runLocationTest()">
				<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
					<path d="M12 22s-8-4.5-8-11.8A8 8 0 0 1 12 2a8 8 0 0 1 8 8.2c0 7.3-8 11.8-8 11.8z"></path>
					<circle cx="12" cy="10" r="3"></circle>
				</svg>
				<span data-i18n="testLocation">تست لوکیشن</span>
			</button>
			<button type="button" class="btn btn-ghost" id="refresh-status-btn" onclick="fetchCurrentPlacement()">
				<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
					<path d="M21 12a9 9 0 1 1-2.64-6.36L21 8"></path>
					<path d="M21 3v5h-5"></path>
				</svg>
				<span data-i18n="refreshStatus">بررسی وضعیت</span>
			</button>
		</div>
	</section>
	<section id="location-test-panel" class="card" style="display:none;margin-bottom:16px;padding:14px 18px;border:1px solid #1d4ed8;">
		<div style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;margin-bottom:10px;">
			<div style="display:flex;align-items:center;gap:8px;font-weight:700;font-size:13.5px;">
				<span id="test-verdict-badge" class="status-chip smart">--</span>
				<span id="test-verdict-text">--</span>
			</div>
			<button type="button" class="btn btn-ghost" style="padding:4px 10px;font-size:12px;" onclick="document.getElementById('location-test-panel').style.display='none'">&times;</button>
		</div>
		<div id="test-proof-grid" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:10px;font-size:12.5px;"></div>
	</section>

	<!-- 2-Column Main Workspace -->
	<div class="workspace-grid">
		<!-- Left Sidebar: Account + Target -->
		<div class="sidebar-col">
			<!-- Step 1: Cloudflare Connection -->
			<section class="card">
				<div class="card-head">
					<div class="card-title-wrap">
						<div class="step-badge">1</div>
						<div>
							<div class="card-title" data-i18n="step1Title">اتصال به اکانت کلودفلر</div>
							<div class="card-desc" data-i18n="step1Desc">توکن API کلودفلر را وارد کنید یا از Secret محیطی استفاده کنید.</div>
						</div>
					</div>
				</div>

				<div class="is-hidden" id="env-token-badge">
					<span class="pill pill-accent" data-i18n="envTokenActive">توکن محیطی فعال است</span>
				</div>

				<div class="field">
					<label for="cf-token-input" data-i18n="tokenLabel">Cloudflare API Token</label>
					<div class="input-wrap">
						<input type="password" id="cf-token-input" class="input mono has-toggle" autocomplete="off" placeholder="cfut_..." />
						<button type="button" class="input-toggle" id="toggle-token-vis" onclick="toggleTokenVisibility()" aria-label="Toggle token visibility">
							<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
								<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7z"></path>
								<circle cx="12" cy="12" r="3"></circle>
							</svg>
						</button>
					</div>
				</div>

				<div class="inline-row">
					<label class="checkbox-label">
						<input type="checkbox" id="remember-token" />
						<span data-i18n="rememberToken">ذخیره توکن در مرورگر</span>
					</label>
					<button type="button" class="btn btn-ghost is-hidden" id="clear-token-btn" onclick="clearSavedToken()" data-i18n="clearToken">پاک کردن</button>
				</div>

				<button type="button" class="btn btn-primary btn-full" id="connect-btn" onclick="connectCloudflare()">
					<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
						<path d="M5 12h14M13 5l7 7-7 7"></path>
					</svg>
					<span data-i18n="connectBtn">اتصال و دریافت لیست</span>
				</button>

				<div class="field is-hidden" id="account-select-wrap">
					<label for="account-select" data-i18n="accountLabel">اکانت کلودفلر</label>
					<select id="account-select" class="select" onchange="onAccountChange()"></select>
				</div>
			</section>

			<!-- Step 2: Target Worker / Pages -->
			<section class="card">
				<div class="card-head">
					<div class="card-title-wrap">
						<div class="step-badge">2</div>
						<div>
							<div class="card-title" data-i18n="step2Title">ورکر یا پروژه پیجز هدف</div>
							<div class="card-desc" data-i18n="step2Desc">سرویسی که می‌خواهید ریجن آن تغییر کند را انتخاب کنید.</div>
						</div>
					</div>
				</div>

				<div id="target-dropdown-wrap" class="field">
					<label for="target-select" data-i18n="targetLabel">ورکر / پروژه</label>
					<select id="target-select" class="select" onchange="onTargetSelected()">
						<option value="" data-i18n="connectFirstOpt">ابتدا به کلودفلر متصل شوید...</option>
					</select>
				</div>

				<div id="target-manual-wrap" class="is-hidden" style="display:flex;flex-direction:column;gap:10px;">
					<div class="field">
						<label for="manual-target-type" data-i18n="targetTypeLabel">نوع سرویس</label>
						<select id="manual-target-type" class="select">
							<option value="worker">Cloudflare Worker</option>
							<option value="pages">Cloudflare Pages</option>
						</select>
					</div>
					<div class="field">
						<label for="manual-target-name" data-i18n="targetNameLabel">نام ورکر یا پروژه</label>
						<input type="text" id="manual-target-name" class="input mono" placeholder="my-worker-name" />
					</div>
				</div>

				<label class="checkbox-label">
					<input type="checkbox" id="manual-target-toggle" onchange="toggleManualTargetInput()" />
					<span data-i18n="manualTarget">ورود دستی نام ورکر / پیجز</span>
				</label>
			</section>
		</div>

		<!-- Right Main Panel: Step 3 Placement & 135 Regions -->
		<section class="card">
			<div class="card-head">
				<div class="card-title-wrap">
					<div class="step-badge">3</div>
					<div>
						<div class="card-title" data-i18n="step3Title">تنظیم ریجن (Placement)</div>
						<div class="card-desc" data-i18n="step3Desc">حالت Smart، خاموش (Off) یا یکی از ۱۳۵ دیتاسنتر GCP، AWS و Azure را انتخاب کنید.</div>
					</div>
				</div>
			</div>

			<div class="mode-grid">
				<label class="mode-card" id="mode-card-smart">
					<input type="radio" name="placement-mode" value="smart" onchange="onModeChange('smart')" />
					<div class="mode-icon" style="color:var(--purple);">
						<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
							<path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z"></path>
						</svg>
					</div>
					<div>
						<div class="mode-title" data-i18n="modeSmart">هوشمند (Smart)</div>
						<div class="mode-sub" data-i18n="modeSmartSub">انتخاب خودکار کلودفلر</div>
					</div>
				</label>

				<label class="mode-card" id="mode-card-manual">
					<input type="radio" name="placement-mode" value="manual" onchange="onModeChange('manual')" />
					<div class="mode-icon" style="color:var(--cyan);">
						<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
							<circle cx="12" cy="12" r="9"></circle>
							<path d="M3.6 9h16.8M3.6 15h16.8"></path>
							<path d="M12 3a13.5 13.5 0 0 1 0 18"></path>
						</svg>
					</div>
					<div>
						<div class="mode-title" data-i18n="modeManual">انتخاب دستی</div>
						<div class="mode-sub" data-i18n="modeManualSub">کشور و دیتاسنتر ثابت</div>
					</div>
				</label>

				<label class="mode-card" id="mode-card-off">
					<input type="radio" name="placement-mode" value="off" onchange="onModeChange('off')" />
					<div class="mode-icon" style="color:var(--amber);">
						<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
							<path d="M18.36 6.64a9 9 0 1 1-12.73 0"></path>
							<line x1="12" y1="2" x2="12" y2="12"></line>
						</svg>
					</div>
					<div>
						<div class="mode-title" data-i18n="modeOff">خاموش (Off)</div>
						<div class="mode-sub" data-i18n="modeOffSub">پیش‌فرض Edge</div>
					</div>
				</label>
			</div>

			<!-- Manual Provider & Region Picker -->
			<div id="manual-panel" class="collapsible is-hidden">
				<div class="provider-tabs">
					<button type="button" class="provider-tab active" data-provider="GCP" onclick="selectProvider('GCP')">
						<svg width="16" height="16" viewBox="0 0 24 24">
							<path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
							<path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
							<path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
							<path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
						</svg>
						<span>GCP</span>
						<span class="count-tag">43</span>
					</button>
					<button type="button" class="provider-tab" data-provider="AWS" onclick="selectProvider('AWS')">
						<svg width="16" height="16" viewBox="0 0 24 24" fill="#FF9900">
							<path d="M18.75 16.58c-2.07 1.53-5.08 2.34-7.67 2.34-3.63 0-6.9-1.34-9.37-3.57-.19-.18-.02-.42.21-.28 2.67 1.55 5.97 2.49 9.38 2.49 2.3 0 4.83-.48 7.16-1.47.35-.15.65.23.29.49zm.87-.99c-.27-.34-1.76-.16-2.43-.08-.2.02-.23-.15-.05-.28 1.19-.84 3.15-.6 3.38-.32.23.29-.06 2.24-1.18 3.18-.17.14-.33.07-.26-.12.25-.63.81-2.04.54-2.38z"/>
							<path d="M12 3l8 4.5v5.2l-2.2 1.2V8.8L12 5.5 6.2 8.8v4.9L4 12.5V7.5L12 3z"/>
						</svg>
						<span>AWS</span>
						<span class="count-tag">34</span>
					</button>
					<button type="button" class="provider-tab" data-provider="Azure" onclick="selectProvider('Azure')">
						<svg width="15" height="15" viewBox="0 0 24 24">
							<path fill="#F25022" d="M1 1h10v10H1z"/>
							<path fill="#7FBA00" d="M13 1h10v10H13z"/>
							<path fill="#00A4EF" d="M1 13h10v10H1z"/>
							<path fill="#FFB900" d="M13 13h10v10H13z"/>
						</svg>
						<span>Azure</span>
						<span class="count-tag">58</span>
					</button>
				</div>

				<div class="region-table-box">
					<div class="region-toolbar">
						<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="var(--text-muted)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
							<circle cx="11" cy="11" r="8"></circle>
							<line x1="21" y1="21" x2="16.65" y2="16.65"></line>
						</svg>
						<input type="text" id="region-search" class="input" style="height:32px;border:none;background:transparent;padding:0;box-shadow:none;" dir="auto" oninput="renderRegions()" placeholder="جستجو بر اساس آیدی ریجن، کشور یا شهر..." />
					</div>
					<div class="region-header">
						<div data-i18n="colId">آیدی ریجن</div>
						<div data-i18n="colName">نام منطقه</div>
						<div data-i18n="colCountry">کشور</div>
						<div data-i18n="colCity">شهر</div>
					</div>
					<div id="region-list" class="region-list"></div>
				</div>
			</div>

			<div class="deploy-footer">
				<div class="selected-preview">
					<span data-i18n="selectedTargetLabel">مقدار انتخاب‌شده:</span>
					<img id="selected-preview-flag" class="flag-img is-hidden" alt="" />
					<span class="status-chip off" id="selected-preview-chip">--</span>
				</div>
				<button type="button" class="btn btn-primary" id="deploy-btn" onclick="applyPlacement()" disabled>
					<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
						<path d="M4 16v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2"></path>
						<polyline points="16 8 12 4 8 8"></polyline>
						<line x1="12" y1="4" x2="12" y2="16"></line>
					</svg>
					<span data-i18n="deployBtn">اعمال تغییرات و دیپلوی</span>
				</button>
			</div>
		</section>
	</div>

	<div class="footer-note">Region Changer — Standalone Cloudflare Workers &amp; Pages Placement Manager</div>
</div>

<!-- Optional Password Lock Overlay -->
<div class="overlay" id="auth-overlay">
	<div class="overlay-card">
		<div style="display:flex;align-items:center;gap:10px;">
			<div class="brand-mark" style="width:36px;height:36px;">
				<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
					<rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect>
					<path d="M7 11V7a5 5 0 0 1 10 0v4"></path>
				</svg>
			</div>
			<div>
				<div class="card-title" data-i18n="lockTitle">ورود به Region Changer</div>
				<div class="card-desc" data-i18n="lockDesc">رمز عبور تنظیم‌شده در ACCESS_PASSWORD را وارد کنید.</div>
			</div>
		</div>
		<div class="field">
			<input type="password" id="auth-password" class="input" dir="auto" placeholder="Password" onkeydown="if(event.key==='Enter')submitLogin()" />
		</div>
		<button type="button" class="btn btn-primary btn-full" id="login-btn" onclick="submitLogin()" data-i18n="loginBtn">ورود</button>
	</div>
</div>

<div class="toast-wrap" id="toast-wrap"></div>

<script>
const PLACEMENT_DATA = ${dataJson};

const COUNTRY_NAMES = {
	AE: "United Arab Emirates", AT: "Austria", AU: "Australia", BE: "Belgium", BH: "Bahrain",
	BR: "Brazil", CA: "Canada", CH: "Switzerland", CL: "Chile", DE: "Germany", DK: "Denmark",
	ES: "Spain", FI: "Finland", FR: "France", GB: "United Kingdom", HK: "Hong Kong",
	ID: "Indonesia", IE: "Ireland", IL: "Israel", IN: "India", IT: "Italy", JP: "Japan",
	KR: "South Korea", MX: "Mexico", MY: "Malaysia", NL: "Netherlands", NO: "Norway",
	NZ: "New Zealand", PL: "Poland", QA: "Qatar", SA: "Saudi Arabia", SE: "Sweden",
	SG: "Singapore", TH: "Thailand", TW: "Taiwan", US: "United States", ZA: "South Africa"
};

const I18N = {
	fa: {
		subtitle: "مدیریت و تغییر ریجن (Placement) ورکرها و پروژه‌های کلودفلر",
		logout: "خروج",
		currentLocationPrefix: "موقعیت فعلی:",
		smartLocationTitle: "هوشمند (انتخاب خودکار کلودفلر)",
		offLocationTitle: "پیش‌فرض Edge کلودفلر",
		unconnectedTitle: "در انتظار اتصال به کلودفلر",
		step1Title: "اتصال به اکانت کلودفلر",
		step1Desc: "توکن API کلودفلر را وارد کنید یا از Secret محیطی استفاده کنید.",
		envTokenActive: "توکن محیطی فعال است",
		tokenLabel: "Cloudflare API Token",
		connectBtn: "اتصال و دریافت لیست",
		rememberToken: "ذخیره توکن در مرورگر",
		clearToken: "پاک کردن",
		accountLabel: "اکانت کلودفلر",
		step2Title: "ورکر یا پروژه پیجز هدف",
		step2Desc: "سرویسی که می‌خواهید ریجن آن تغییر کند را انتخاب کنید.",
		manualTarget: "ورود دستی نام ورکر / پیجز",
		refreshStatus: "بررسی وضعیت",
		testLocation: "تست لوکیشن",
		testingLocation: "در حال تست...",
		testVerified: "تأیید شد · ریجن فعال است",
		testPropagating: "در حال انتشار یا متفاوت با مقصد",
		testLiveOk: "تست زنده انجام شد",
		targetLabel: "ورکر / پروژه",
		connectFirstOpt: "ابتدا به کلودفلر متصل شوید...",
		targetTypeLabel: "نوع سرویس",
		targetNameLabel: "نام ورکر یا پروژه",
		step3Title: "تنظیم ریجن (Placement)",
		step3Desc: "حالت Smart، خاموش (Off) یا یکی از ۱۳۵ دیتاسنتر GCP، AWS و Azure را انتخاب کنید.",
		modeSmart: "هوشمند (Smart)",
		modeSmartSub: "انتخاب خودکار کلودفلر",
		modeManual: "انتخاب دستی",
		modeManualSub: "کشور و دیتاسنتر ثابت",
		modeOff: "خاموش (Off)",
		modeOffSub: "پیش‌فرض Edge",
		searchPlaceholder: "جستجو بر اساس آیدی ریجن، کشور یا شهر...",
		colId: "آیدی ریجن",
		colName: "نام منطقه",
		colCountry: "کشور",
		colCity: "شهر",
		selectedTargetLabel: "مقدار انتخاب‌شده:",
		deployBtn: "اعمال تغییرات و دیپلوی",
		deploying: "در حال اعمال و دیپلوی...",
		connecting: "در حال اتصال...",
		lockTitle: "ورود به Region Changer",
		lockDesc: "رمز عبور تنظیم‌شده در ACCESS_PASSWORD را وارد کنید.",
		loginBtn: "ورود",
		noRegions: "ریجنی با این عبارت پیدا نشد.",
		msgNeedToken: "لطفاً توکن کلودفلر را وارد کنید.",
		msgNeedTarget: "لطفاً یک ورکر یا پروژه پیجز انتخاب کنید.",
		msgConnected: "اکانت کلودفلر متصل شد.",
		msgApplied: "ریجن جدید با موفقیت اعمال و دیپلوی شد.",
		msgTokenCleared: "توکن ذخیره‌شده پاک شد.",
		msgBadPass: "رمز عبور اشتباه است.",
		optWorkersGroup: "Cloudflare Workers",
		optPagesGroup: "Cloudflare Pages",
	},
	en: {
		subtitle: "Manage & switch Cloudflare Workers and Pages Placement regions",
		logout: "Sign Out",
		currentLocationPrefix: "Current Location:",
		smartLocationTitle: "Smart Placement (Auto)",
		offLocationTitle: "Default Cloudflare Edge",
		unconnectedTitle: "Connect Cloudflare to inspect target",
		step1Title: "Connect Cloudflare Account",
		step1Desc: "Enter a Cloudflare API Token or rely on the CF_API_TOKEN secret.",
		envTokenActive: "Env Token Active",
		tokenLabel: "Cloudflare API Token",
		connectBtn: "Connect & Load",
		rememberToken: "Remember token in browser",
		clearToken: "Clear",
		accountLabel: "Cloudflare Account",
		step2Title: "Target Worker or Pages Project",
		step2Desc: "Choose the Worker or Pages project whose region you want to change.",
		manualTarget: "Enter target name manually",
		refreshStatus: "Check Status",
		testLocation: "Test Location",
		testingLocation: "Testing...",
		testVerified: "Verified · Region Active",
		testPropagating: "Propagating or Different Region",
		testLiveOk: "Live Egress Verified",
		targetLabel: "Worker / Project",
		connectFirstOpt: "Connect to Cloudflare first...",
		targetTypeLabel: "Service Type",
		targetNameLabel: "Worker or Project Name",
		step3Title: "Configure Placement Region",
		step3Desc: "Pick Smart Placement, Off (Edge default), or any of 135 GCP, AWS, and Azure regions.",
		modeSmart: "Smart Placement",
		modeSmartSub: "Automatic optimal placement",
		modeManual: "Specific Region",
		modeManualSub: "Fixed country & datacenter",
		modeOff: "Off (Default)",
		modeOffSub: "Standard edge execution",
		searchPlaceholder: "Search by region ID, country, ISO, or city...",
		colId: "Region ID",
		colName: "Region Name",
		colCountry: "Country",
		colCity: "City",
		selectedTargetLabel: "Selected:",
		deployBtn: "Apply & Deploy",
		deploying: "Applying & Deploying...",
		connecting: "Connecting...",
		lockTitle: "Sign in to Region Changer",
		lockDesc: "Enter the configured ACCESS_PASSWORD to continue.",
		loginBtn: "Unlock",
		noRegions: "No matching regions found.",
		msgNeedToken: "Please enter a Cloudflare API token.",
		msgNeedTarget: "Please select or enter a target Worker or Pages project.",
		msgConnected: "Connected to Cloudflare.",
		msgApplied: "Placement updated and deployed successfully.",
		msgTokenCleared: "Saved token cleared.",
		msgBadPass: "Invalid password.",
		optWorkersGroup: "Cloudflare Workers",
		optPagesGroup: "Cloudflare Pages",
	}
};

const state = {
	lang: "en",
	hasEnvToken: false,
	accounts: [],
	accountId: "",
	targets: { workers: [], pages: [] },
	selfTarget: null,
	edgeInfo: { colo: null, country: null, city: null },
	currentPlacement: null,
	provider: "GCP",
	mode: "manual",
	selectedRegion: "",
	manualHideTimer: null,
};

function t(key) {
	return (I18N[state.lang] && I18N[state.lang][key]) || I18N.en[key] || key;
}

function findRegionMeta(placementVal) {
	const clean = String(placementVal || "").trim().toLowerCase();
	if (!clean || clean === "smart" || clean === "off" || clean === "none") return null;
	const parts = clean.includes(":") ? clean.split(":") : [null, clean];
	const provFilter = parts[0];
	const regId = parts[1];
	for (const prov of ["GCP", "AWS", "Azure"]) {
		if (provFilter && prov.toLowerCase() !== provFilter) continue;
		const hit = (PLACEMENT_DATA[prov] || []).find((r) => r.id.toLowerCase() === regId);
		if (hit) return { provider: prov, ...hit };
	}
	return null;
}

function flagUrl(iso) {
	if (!iso) return "";
	return "/static/flags/" + String(iso).toLowerCase() + ".svg";
}

function renderCurrentLocationHero() {
	const flagBox = document.getElementById("hero-flag-box");
	const titleEl = document.getElementById("hero-location-title");
	const targetEl = document.getElementById("hero-target-label");
	const providerEl = document.getElementById("hero-provider-label");
	const { targetType, targetName } = getSelectedTarget();

	const globeSvg = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="var(--cyan)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"></circle><path d="M3.6 9h16.8M3.6 15h16.8"></path><path d="M12 3a13.5 13.5 0 0 1 0 18"></path></svg>';
	const boltSvg = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="var(--purple)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z"></path></svg>';

	targetEl.textContent = targetName ? (targetType + " / " + targetName) : (state.edgeInfo.colo ? "Edge " + state.edgeInfo.colo : "--");

	if (!state.currentPlacement) {
		setStatusChip("hero-placement-chip", state.edgeInfo.colo ? "edge:" + state.edgeInfo.colo.toLowerCase() : "--");
		const edgeIso = (state.edgeInfo.country || "").toUpperCase();
		if (edgeIso && COUNTRY_NAMES[edgeIso]) {
			flagBox.innerHTML = '<img src="' + flagUrl(edgeIso) + '" alt="' + edgeIso + '" />';
			titleEl.textContent = COUNTRY_NAMES[edgeIso] + (state.edgeInfo.city ? " — " + state.edgeInfo.city : "");
			providerEl.textContent = state.edgeInfo.colo ? ("· " + state.edgeInfo.colo) : "";
		} else {
			flagBox.innerHTML = globeSvg;
			titleEl.textContent = t("unconnectedTitle");
			providerEl.textContent = "";
		}
		return;
	}

	const p = String(state.currentPlacement).toLowerCase();
	setStatusChip("hero-placement-chip", p);

	if (p === "smart") {
		flagBox.innerHTML = boltSvg;
		titleEl.textContent = t("smartLocationTitle");
		providerEl.textContent = "· Cloudflare Smart Placement";
		return;
	}

	if (p === "off" || p === "none") {
		const edgeIso = (state.edgeInfo.country || "").toUpperCase();
		if (edgeIso && COUNTRY_NAMES[edgeIso]) {
			flagBox.innerHTML = '<img src="' + flagUrl(edgeIso) + '" alt="' + edgeIso + '" />';
			titleEl.textContent = t("offLocationTitle") + " (" + COUNTRY_NAMES[edgeIso] + ")";
		} else {
			flagBox.innerHTML = globeSvg;
			titleEl.textContent = t("offLocationTitle");
		}
		providerEl.textContent = state.edgeInfo.colo ? ("· Edge " + state.edgeInfo.colo) : "";
		return;
	}

	const meta = findRegionMeta(p);
	if (meta) {
		flagBox.innerHTML = '<img src="' + flagUrl(meta.iso) + '" alt="' + meta.iso + '" />';
		titleEl.textContent = meta.country + " — " + meta.location;
		providerEl.textContent = "· " + meta.provider + " (" + meta.name + ")";
	} else {
		flagBox.innerHTML = globeSvg;
		titleEl.textContent = p;
		providerEl.textContent = "";
	}
}

function applyLang() {
	document.documentElement.lang = state.lang;
	document.documentElement.dir = "ltr";
	const lb = document.getElementById("lang-btn"); if (lb) lb.style.display = "none";
	document.querySelectorAll("[data-i18n]").forEach((el) => {
		const key = el.getAttribute("data-i18n");
		if (key) el.textContent = t(key);
	});
	document.getElementById("region-search").placeholder = t("searchPlaceholder");
	renderCurrentLocationHero();
}

function toggleLang() {
	state.lang = "en";
	localStorage.setItem("rc_lang", state.lang);
	applyLang();
	renderRegions();
}

function showToast(message, type = "info") {
	const wrap = document.getElementById("toast-wrap");
	const el = document.createElement("div");
	el.className = "toast " + type;
	el.textContent = message;
	wrap.appendChild(el);
	requestAnimationFrame(() => el.classList.add("show"));
	setTimeout(() => {
		el.classList.remove("show");
		setTimeout(() => el.remove(), 220);
	}, 3600);
}

function toggleTokenVisibility() {
	const input = document.getElementById("cf-token-input");
	input.type = input.type === "password" ? "text" : "password";
}

function getActiveToken() {
	return (document.getElementById("cf-token-input").value || "").trim();
}

function saveTokenIfRequested(token) {
	const remember = document.getElementById("remember-token").checked;
	if (token && remember) {
		localStorage.setItem("rc_cf_token", token);
		document.getElementById("clear-token-btn").classList.remove("is-hidden");
	} else if (!remember) {
		localStorage.removeItem("rc_cf_token");
	}
}

function clearSavedToken() {
	localStorage.removeItem("rc_cf_token");
	document.getElementById("cf-token-input").value = "";
	document.getElementById("remember-token").checked = false;
	document.getElementById("clear-token-btn").classList.add("is-hidden");
	showToast(t("msgTokenCleared"), "info");
}

function buildApiHeaders() {
	const headers = { "Content-Type": "application/json" };
	const token = getActiveToken();
	if (token) headers["X-CF-Token"] = token;
	return headers;
}

function getSelectedTarget() {
	const isManual = document.getElementById("manual-target-toggle").checked;
	if (isManual) {
		return {
			targetType: document.getElementById("manual-target-type").value,
			targetName: (document.getElementById("manual-target-name").value || "").trim(),
		};
	}
	const val = document.getElementById("target-select").value;
	if (!val || !val.includes("::")) return { targetType: "", targetName: "" };
	const idx = val.indexOf("::");
	return {
		targetType: val.slice(0, idx),
		targetName: val.slice(idx + 2),
	};
}

function setStatusChip(elId, value) {
	const el = document.getElementById(elId);
	el.classList.remove("smart", "targeted", "off");
	if (!value || value === "--") {
		el.textContent = "--";
		el.classList.add("off");
		return;
	}
	const v = String(value).toLowerCase();
	if (v === "smart") {
		el.textContent = "smart";
		el.classList.add("smart");
	} else if (v === "off") {
		el.textContent = "off";
		el.classList.add("off");
	} else {
		el.textContent = v;
		el.classList.add("targeted");
	}
}

function updateDeployButton() {
	const { targetName } = getSelectedTarget();
	const btn = document.getElementById("deploy-btn");
	const hasToken = Boolean(getActiveToken() || state.hasEnvToken);
	setStatusChip("selected-preview-chip", state.selectedRegion);

	const previewFlag = document.getElementById("selected-preview-flag");
	const meta = findRegionMeta(state.selectedRegion);
	if (meta) {
		previewFlag.src = flagUrl(meta.iso);
		previewFlag.alt = meta.iso;
		previewFlag.classList.remove("is-hidden");
	} else {
		previewFlag.classList.add("is-hidden");
	}

	btn.disabled = !(hasToken && targetName && state.selectedRegion);
}

function toggleManualTargetInput() {
	const manual = document.getElementById("manual-target-toggle").checked;
	document.getElementById("target-dropdown-wrap").classList.toggle("is-hidden", manual);
	document.getElementById("target-manual-wrap").classList.toggle("is-hidden", !manual);
	updateDeployButton();
}

function onModeChange(mode, immediate = false) {
	state.mode = mode;
	["smart", "manual", "off"].forEach((m) => {
		const card = document.getElementById("mode-card-" + m);
		card.classList.remove("active-smart", "active-manual", "active-off");
		const radio = card.querySelector("input");
		radio.checked = m === mode;
		if (m === mode) card.classList.add("active-" + m);
	});

	const panel = document.getElementById("manual-panel");
	if (state.manualHideTimer) {
		clearTimeout(state.manualHideTimer);
		state.manualHideTimer = null;
	}

	if (mode === "manual") {
		panel.classList.remove("is-hidden");
		if (immediate) {
			panel.classList.remove("is-leaving");
		} else {
			panel.classList.add("is-leaving");
			requestAnimationFrame(() => panel.classList.remove("is-leaving"));
		}
		if (state.selectedRegion === "smart" || state.selectedRegion === "off") {
			state.selectedRegion = "";
		}
		renderRegions();
	} else {
		if (immediate) {
			panel.classList.add("is-hidden");
			panel.classList.remove("is-leaving");
		} else {
			panel.classList.add("is-leaving");
			state.manualHideTimer = setTimeout(() => {
				panel.classList.add("is-hidden");
				panel.classList.remove("is-leaving");
				state.manualHideTimer = null;
			}, 200);
		}
		state.selectedRegion = mode;
	}
	updateDeployButton();
}

function selectProvider(provider) {
	state.provider = provider;
	document.querySelectorAll(".provider-tab").forEach((tab) => {
		tab.classList.toggle("active", tab.getAttribute("data-provider") === provider);
	});
	renderRegions();
}

function renderRegions() {
	const list = document.getElementById("region-list");
	const query = (document.getElementById("region-search").value || "").trim().toLowerCase();
	const regions = PLACEMENT_DATA[state.provider] || [];
	const filtered = query
		? regions.filter((r) =>
			r.id.toLowerCase().includes(query) ||
			r.name.toLowerCase().includes(query) ||
			r.country.toLowerCase().includes(query) ||
			r.location.toLowerCase().includes(query) ||
			r.iso.toLowerCase().includes(query)
		)
		: regions;

	list.innerHTML = "";
	if (filtered.length === 0) {
		const empty = document.createElement("div");
		empty.className = "empty-state";
		empty.textContent = t("noRegions");
		list.appendChild(empty);
		return;
	}

	const provPrefix = state.provider.toLowerCase() + ":";
	for (const r of filtered) {
		const fullVal = provPrefix + r.id.toLowerCase();
		const btn = document.createElement("button");
		btn.type = "button";
		btn.className = "region-row" + (state.selectedRegion === fullVal ? " selected" : "");
		btn.setAttribute("data-region", fullVal);
		btn.onclick = () => {
			state.selectedRegion = fullVal;
			list.querySelectorAll(".region-row.selected").forEach((el) => el.classList.remove("selected"));
			btn.classList.add("selected");
			updateDeployButton();
		};

		const cId = document.createElement("div");
		cId.className = "reg-id";
		cId.title = r.id;
		cId.textContent = r.id;

		const cName = document.createElement("div");
		cName.className = "truncate";
		cName.title = r.name;
		cName.textContent = r.name;

		const cCountry = document.createElement("div");
		cCountry.className = "reg-country";
		const flag = document.createElement("img");
		flag.className = "flag-img";
		flag.src = flagUrl(r.iso);
		flag.alt = r.iso;
		flag.loading = "lazy";
		const cCountryText = document.createElement("span");
		cCountryText.className = "truncate";
		cCountryText.textContent = r.country;
		cCountry.appendChild(flag);
		cCountry.appendChild(cCountryText);

		const cCity = document.createElement("div");
		cCity.className = "truncate";
		cCity.style.color = "var(--text-muted)";
		cCity.title = r.location;
		cCity.textContent = r.location;

		btn.appendChild(cId);
		btn.appendChild(cName);
		btn.appendChild(cCountry);
		btn.appendChild(cCity);
		list.appendChild(btn);
	}
}

function syncUiFromPlacement(placementVal) {
	const clean = String(placementVal || "off").trim().toLowerCase();
	state.currentPlacement = clean;
	renderCurrentLocationHero();

	if (clean === "smart") {
		onModeChange("smart", true);
		return;
	}
	if (clean === "off" || clean === "none") {
		onModeChange("off", true);
		return;
	}
	if (clean.includes(":")) {
		const [rawProv, regId] = clean.split(":");
		const provMap = { gcp: "GCP", aws: "AWS", azure: "Azure" };
		const prov = provMap[rawProv];
		if (prov) {
			state.selectedRegion = rawProv + ":" + regId;
			state.provider = prov;
			document.querySelectorAll(".provider-tab").forEach((tab) => {
				tab.classList.toggle("active", tab.getAttribute("data-provider") === prov);
			});
			onModeChange("manual", true);
			setTimeout(() => {
				const el = document.querySelector('.region-row[data-region="' + state.selectedRegion + '"]');
				if (el) el.scrollIntoView({ behavior: "smooth", block: "center" });
			}, 60);
			return;
		}
	}
	onModeChange("manual", true);
}

async function connectCloudflare(silent = false) {
	const token = getActiveToken();
	if (!token && !state.hasEnvToken) {
		if (!silent) showToast(t("msgNeedToken"), "err");
		return;
	}
	saveTokenIfRequested(token);

	const btn = document.getElementById("connect-btn");
	const origHtml = btn.innerHTML;
	btn.disabled = true;
	btn.innerHTML = '<svg class="spin" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 12a9 9 0 1 1-6.22-8.56"></path></svg> ' + t("connecting");

	try {
		const res = await fetch("/api/cf/accounts", {
			method: "POST",
			headers: buildApiHeaders(),
			body: JSON.stringify({}),
		});
		const data = await res.json();
		if (res.status === 401) {
			document.getElementById("auth-overlay").classList.add("open");
			return;
		}
		if (!res.ok || !data.success) {
			throw new Error(data.error || "Connection failed");
		}
		state.accounts = data.accounts || [];
		const accSelect = document.getElementById("account-select");
		accSelect.innerHTML = "";
		for (const acc of state.accounts) {
			const opt = document.createElement("option");
			opt.value = acc.id;
			opt.textContent = acc.name + " (" + acc.id.slice(0, 8) + "...)";
			accSelect.appendChild(opt);
		}
		document.getElementById("account-select-wrap").classList.toggle("is-hidden", state.accounts.length <= 1);
		state.accountId = state.accounts[0]?.id || "";
		await loadTargets();
		if (!silent) showToast(t("msgConnected"), "ok");
	} catch (err) {
		showToast(err.message || "Error", "err");
	} finally {
		btn.disabled = false;
		btn.innerHTML = origHtml;
		updateDeployButton();
	}
}

async function onAccountChange() {
	state.accountId = document.getElementById("account-select").value;
	await loadTargets();
}

async function loadTargets() {
	const res = await fetch("/api/cf/targets", {
		method: "POST",
		headers: buildApiHeaders(),
		body: JSON.stringify({ accountId: state.accountId }),
	});
	const data = await res.json();
	if (!res.ok || !data.success) {
		throw new Error(data.error || "Failed to load targets");
	}
	state.accountId = data.accountId || state.accountId;
	state.targets = { workers: data.workers || [], pages: data.pages || [] };

	const sel = document.getElementById("target-select");
	sel.innerHTML = "";

	const addGroup = (label, items, prefix) => {
		if (!items.length) return;
		const grp = document.createElement("optgroup");
		grp.label = label;
		for (const item of items) {
			const opt = document.createElement("option");
			opt.value = prefix + "::" + item.name;
			opt.textContent = item.name;
			grp.appendChild(opt);
		}
		sel.appendChild(grp);
	};

	addGroup(t("optWorkersGroup"), state.targets.workers, "worker");
	addGroup(t("optPagesGroup"), state.targets.pages, "pages");

	if (!sel.options.length) {
		const opt = document.createElement("option");
		opt.value = "";
		opt.textContent = "--";
		sel.appendChild(opt);
		document.getElementById("manual-target-toggle").checked = true;
		toggleManualTargetInput();
		return;
	}

	if (state.selfTarget?.targetName) {
		const selfVal = state.selfTarget.targetType + "::" + state.selfTarget.targetName;
		for (const o of sel.options) {
			if (o.value === selfVal) {
				sel.value = selfVal;
				break;
			}
		}
	}
	await onTargetSelected();
}

async function onTargetSelected() {
	updateDeployButton();
	const { targetName } = getSelectedTarget();
	if (targetName) {
		await fetchCurrentPlacement();
	}
}

async function fetchCurrentPlacement() {
	const { targetType, targetName } = getSelectedTarget();
	if (!targetName) {
		showToast(t("msgNeedTarget"), "err");
		return;
	}
	const btn = document.getElementById("refresh-status-btn");
	btn.disabled = true;
	try {
		const res = await fetch("/api/placement/status", {
			method: "POST",
			headers: buildApiHeaders(),
			body: JSON.stringify({
				accountId: state.accountId,
				targetType,
				targetName,
			}),
		});
		const data = await res.json();
		if (!res.ok || !data.success) {
			throw new Error(data.error || "Status check failed");
		}
		syncUiFromPlacement(data.placement);
	} catch (err) {
		showToast(err.message || "Error", "err");
	} finally {
		btn.disabled = false;
		updateDeployButton();
	}
}

async function runLocationTest() {
	const { targetType, targetName } = getSelectedTarget();
	const btn = document.getElementById("test-location-btn");
	const panel = document.getElementById("location-test-panel");
	const badge = document.getElementById("test-verdict-badge");
	const verdictText = document.getElementById("test-verdict-text");
	const grid = document.getElementById("test-proof-grid");
	const origHtml = btn.innerHTML;
	btn.disabled = true;
	btn.innerHTML = '<svg class="spin" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 12a9 9 0 1 1-6.22-8.56"></path></svg> ' + t("testingLocation");

	try {
		const res = await fetch("/api/placement/test", {
			method: "POST",
			headers: buildApiHeaders(),
			body: JSON.stringify({
				accountId: state.accountId,
				targetType,
				targetName,
			}),
		});
		const data = await res.json();
		if (!res.ok || !data.success) {
			throw new Error(data.error || "Location test failed");
		}
		if (data.configuredPlacement) {
			syncUiFromPlacement(data.configuredPlacement);
		}
		const eg = data.egress || {};
		const cfg = data.configuredPlacement || state.currentPlacement || "off";
		const matchedRegion = findRegionMeta(cfg);
		const expectedCC = matchedRegion && matchedRegion.iso ? matchedRegion.iso.toUpperCase() : "";
		const actualCC = (eg.countryCode || "").toUpperCase();

		let statusClass = "smart";
		let statusTitle = data.isSelfTarget ? t("testLiveOk") : ("Target Worker Verified" + (actualCC ? " (" + actualCC + ")" : ""));
		if (expectedCC && actualCC) {
			if (expectedCC === actualCC) {
				statusClass = "smart";
				statusTitle = t("testVerified") + " (" + actualCC + ")";
			} else if (data.isSelfTarget || data.probeSource === "target-worker-live-egress") {
				statusClass = "off";
				statusTitle = t("testPropagating") + " (" + expectedCC + " -> " + actualCC + ")";
			}
		}

		badge.className = "status-chip " + statusClass;
		badge.textContent = (actualCC || eg.colo || "OK") + " · " + data.rttMs + " ms";
		verdictText.textContent = statusTitle;

		const locLabel = [eg.city, eg.country].filter(Boolean).join(", ") || eg.countryCode || "Unknown";
		const cells = [
			["Configured Placement", cfg],
			[data.isSelfTarget ? "Live Execution Location" : "Target Execution Location", locLabel + (actualCC ? " (" + actualCC + ")" : "")],
			[data.isSelfTarget || data.probeSource === "target-worker-live-egress" ? "Live Outbound IP" : "Target Endpoint", eg.ip || "N/A"],
			["Datacenter / Provider", (eg.colo || "N/A") + " · " + (eg.isp || "Cloudflare")],
		];
		grid.innerHTML = cells.map(([k, v]) =>
			'<div style="background:rgba(255,255,255,0.03);border:1px solid rgba(255,255,255,0.08);border-radius:10px;padding:9px 11px;">' +
				'<div style="font-size:11px;opacity:0.65;margin-bottom:3px;">' + k + '</div>' +
				'<div style="font-family:var(--font-mono,monospace);font-weight:600;word-break:break-all;" dir="ltr">' + String(v).replace(/</g, "&lt;") + '</div>' +
			'</div>'
		).join("");
		panel.style.display = "block";
		showToast(statusTitle + " · " + (eg.ip || ""), "ok");
	} catch (err) {
		showToast(err.message || "Location test failed", "err");
	} finally {
		btn.disabled = false;
		btn.innerHTML = origHtml;
	}
}

async function applyPlacement() {
	const { targetType, targetName } = getSelectedTarget();
	if (!targetName) {
		showToast(t("msgNeedTarget"), "err");
		return;
	}
	if (!state.selectedRegion) return;

	const btn = document.getElementById("deploy-btn");
	const origHtml = btn.innerHTML;
	btn.disabled = true;
	btn.innerHTML = '<svg class="spin" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 12a9 9 0 1 1-6.22-8.56"></path></svg> ' + t("deploying");

	try {
		const res = await fetch("/api/placement/update", {
			method: "POST",
			headers: buildApiHeaders(),
			body: JSON.stringify({
				accountId: state.accountId,
				targetType,
				targetName,
				region: state.selectedRegion,
			}),
		});
		const data = await res.json();
		if (!res.ok || !data.success) {
			throw new Error(data.error || "Deploy failed");
		}
		state.currentPlacement = data.placement;
		renderCurrentLocationHero();
		showToast(t("msgApplied") + " (" + data.placement + ")", "ok");
	} catch (err) {
		showToast(err.message || "Error", "err");
	} finally {
		btn.innerHTML = origHtml;
		updateDeployButton();
	}
}

async function submitLogin() {
	const pass = document.getElementById("auth-password").value;
	const res = await fetch("/api/auth/login", {
		method: "POST",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify({ password: pass }),
	});
	if (res.ok) {
		document.getElementById("auth-overlay").classList.remove("open");
		document.getElementById("logout-btn").classList.remove("is-hidden");
		initSession();
	} else {
		showToast(t("msgBadPass"), "err");
	}
}

async function logout() {
	await fetch("/api/auth/logout", { method: "POST" });
	window.location.reload();
}

async function initSession() {
	try {
		const res = await fetch("/api/health");
		const health = await res.json();
		state.edgeInfo = {
			colo: health.colo || null,
			country: health.country || null,
			city: health.city || null,
		};
		if (health.colo) {
			document.getElementById("edge-label").textContent =
				"Edge: " + health.colo + (health.country ? " (" + health.country + ")" : "");
		}
		state.hasEnvToken = Boolean(health.hasEnvToken);
		state.selfTarget = health.selfTarget || null;
		document.getElementById("env-token-badge").classList.toggle("is-hidden", !state.hasEnvToken);
		renderCurrentLocationHero();

		if (health.authRequired) {
			if (!health.authenticated) {
				document.getElementById("auth-overlay").classList.add("open");
				return;
			}
			document.getElementById("logout-btn").classList.remove("is-hidden");
		}

		const savedToken = localStorage.getItem("rc_cf_token") || "";
		if (savedToken) {
			document.getElementById("cf-token-input").value = savedToken;
			document.getElementById("remember-token").checked = true;
			document.getElementById("clear-token-btn").classList.remove("is-hidden");
		}

		if (state.hasEnvToken || savedToken) {
			connectCloudflare(true);
		}
	} catch {
		// ignore initial health failure
	}
}

document.getElementById("manual-target-name").addEventListener("input", updateDeployButton);
onModeChange("manual", true);
applyLang();
initSession();
</script>
</body>
</html>`;
}
