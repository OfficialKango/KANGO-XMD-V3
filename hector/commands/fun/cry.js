const { sendReaction } = require('../../../kango/fun-api');
module.exports = [{
  command: ["cry"],
  operate: async (Kangox) => sendReaction({ ...Kangox, command: "cry" })
}];
