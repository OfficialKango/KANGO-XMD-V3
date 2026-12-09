'use strict';

const { handleAntiGroupTagCommand } = require('../../../kango/antiGroupTag');

module.exports = [{
    command: ['antigrouptag'],
    operate: async (context) => handleAntiGroupTagCommand(context),
  }];
