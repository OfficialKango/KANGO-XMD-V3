const { sendReaction } = require('../../../kango/fun-api');
module.exports = [{
  command: ["hug"],
  operate: async (Kangox) => sendReaction({ ...Kangox, command: "hug" })
}];
