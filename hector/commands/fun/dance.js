const { sendReaction } = require('../../../kango/fun-api');
module.exports = [{
  command: ["dance"],
  operate: async (Kangox) => sendReaction({ ...Kangox, command: "dance" })
}];
