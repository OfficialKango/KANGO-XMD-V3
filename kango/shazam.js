const AcrCloud = require('acrcloud');

// Keep the existing provider credentials and region configuration unchanged.
const acr = new AcrCloud({
  host: 'identify-eu-west-1.acrcloud.com',
  access_key: '882a7ef12dc0dc408f70a2f3f4724340',
  access_secret: 'qVvKAxknV7bUdtxjXS22b5ssvWYxpnVndhy2isXP',
});

module.exports = { acr };
