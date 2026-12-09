const { sendReaction } = require('../../../kango/fun-api');
module.exports = [{
  command: ["gecg"],
  operate: async (Kangox) => sendReaction({ ...Kangox, command: "gecg" })
}];
