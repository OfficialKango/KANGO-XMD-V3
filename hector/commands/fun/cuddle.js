const { sendReaction } = require('../../../kango/fun-api');
module.exports = [{
  command: ["cuddle"],
  operate: async (Kangox) => sendReaction({ ...Kangox, command: "cuddle" })
}];
