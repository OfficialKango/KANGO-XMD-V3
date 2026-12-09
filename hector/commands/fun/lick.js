const { sendReaction } = require('../../../kango/fun-api');
module.exports = [{
  command: ["lick"],
  operate: async (Kangox) => sendReaction({ ...Kangox, command: "lick" })
}];
