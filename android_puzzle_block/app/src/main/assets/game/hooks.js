var gradle = { log: function(val){val && console.log( gradle.isMobile && (typeof val === 'object') ? JSON.stringify(val) : val );},
/**
	GRADLE - KNOWLEDGE IS POWER
	***** JACOB SERVICES LLC ***
    ***** PROPRIETARY CODE *****
    @author : gradle (jacob.services@outlook.com)
	@date: 10/26/2021 14:43:00
	@version: 7.0.3
	copyright @2021
*/
	intervalAds    : 3,     //Ads each interval for example each 3 times
    fullsize	   : true,
	
	//Game texts :
	//=============
	text:{
		SCORE 				: "SCORE",
		SCORE_CASE 			: "Score",
		SCORE_GAMEOVER 		: "TOTAL SCORE",
		LEVEL_UPPERCASE 	: "LEVEL",
		LEVEL 				: "LEVEL",
		GAMEOVER 			: "GAME OVER",
		GAME_COMPLETED 		: "GAME COMPLETED",
		HOW_TO_PLAY 		: "HOW TO PLAY",
		SELECT_A_LEVEL 		: "SELECT A LEVEL",
		PAUSE 				: "Pause",
		FINAL_SCORE 		: "FINAL SCORE",
		ARE_SURE 			: "ARE YOU SURE?",
		CREDITS_DEVELOPED 	: "DEVELOPED BY",
		CREDITS_DEV_NAME  	: "GRADLE 2019",
		LINK1 				: "MORE GAMES",
		RESET 				: "ARE YOU SURE? ALL YOUR PREVIOUS SCORES WILL BE DELETED!",
		NEXT  				: "NEXT",
		LINES 				: "LINES",

		FONT	 			: "cartoon" // font family here
	},
	
	
	//Events manager :
	//================
    event: function(ev, msg){
		if(gradle.process(ev,msg))
        switch(ev){

		case 'first_start':   //First start
			//gradle.showInter();
			break;

		case 'start_session':   //button play
			gradle.showInter();
			break;
		case 'end_session':   //button home on popup game over
			//gradle.showInter();
			break;
		case 'start_level':

			break;
		case 'end_level': //event on gameover
			//gradle.showInter();
			break;
		case 'logo_click':    //on click logo of credits
			gradle.event('btn_more');
			break;
			
		case 'test':
			//gradle.checkInterval() && gradle.showInter();
			break;
		
        }
    },

	//Config :
	//========
    oMain: new CMain({
        level_up_lines: 10, //EVERY N LINES IS FILL
        score_line: [40, 100, 300, 1200], //ADD THIS VALUE TO SCORE WHEN DESTROY LINES
        blocks_occurence: [19, 19, 19, 12, 12, 7, 11], //BLOCKS SPAWN OCCURENCE
        start_refresh_game: 1,
		min_refresh_game: 0.05, //MINIUM REFRESH FOR GAME UPDATE (MAX VELOCITY OF GAME)
        step_decrease_refresh_game: 0.25, //EVERY LEVEL UP REFRESH VALUE IS DECREASE
        fullscreen: false,     //MUST BE FALSE
        check_orientation: true, //SET TO FALSE IF YOU DON'T WANT TO SHOW ORIENTATION ALERT ON MOBILE DEVICES
    }),





    //Ready : /!\ DO NOT CHANGE, ONLY IF YOU ARE AN EXPERT.
    //=========================
	start: function(){
		$(gradle.oMain).on("start_session", function (evt) {
            if (getParamValue('ctl-arcade') === "true") {
                parent.__ctlArcadeStartSession();
            }
            gradle.event("start_session");
        });

        $(gradle.oMain).on("end_session", function (evt) {
            if (getParamValue('ctl-arcade') === "true") {
                parent.__ctlArcadeEndSession();
            }
            gradle.event("end_session");
        });

        $(gradle.oMain).on("start_level", function (evt, iLevel) {
            if (getParamValue('ctl-arcade') === "true") {
                parent.__ctlArcadeStartLevel({level: iLevel});
            }
            gradle.event("start_level");
        });

        $(gradle.oMain).on("end_level", function (evt, iLevel) {
            if (getParamValue('ctl-arcade') === "true") {
                parent.__ctlArcadeEndLevel({level: iLevel});
            }
            gradle.event("end_level");
        });

        $(gradle.oMain).on("restart_level", function (evt, iLevel) {
            if (getParamValue('ctl-arcade') === "true") {
                parent.__ctlArcadeRestartLevel({level: iLevel});
            }
            gradle.event("restart_level");
        });

        $(gradle.oMain).on("save_score", function (evt, iScore) {
            if (getParamValue('ctl-arcade') === "true") {
                parent.__ctlArcadeSaveScore({score: iScore});
            }
            gradle.event("save_score");
        });
		
		sizeHandler();
		setTimeout(function(){gradle.event_ext('hide_splash');sizeHandler();}, 1000);
    },
	pause: function(){
		console.log('gradle pause ...');
		//Howler.mute(true);
		gradle.oMain.stopUpdate();
    },
	resume: function(){
		console.log('gradle resume ...');
		// !gradle.mute && Howler.mute(false);
		gradle.oMain.startUpdate();
    },

    run: function() {
        gradle.event('first_start');
		gradle.isMobile = ( /(ipad|iphone|ipod|android|windows phone)/i.test(navigator.userAgent) );
        document.addEventListener("visibilitychange", gradle.onVisibilityChanged, false);
		gradle.start();
    },

	mute: false,
    event_ext: function(val){
		if(this.isMobile && typeof jacob!='undefined'){
			jacob.do_event(val);
		}
	},

	old_ev: null,
    process: function(ev, msg){
		if(gradle.old_ev ==ev){
			if(ev=='button_share' || ev=='button_play'){
				console.log('repeat');
				//return false;
			}
		}
        if(ev=='state_game_create'){
			null != game && (game.sound.mute = !1, game.paused = !1);
			//this.triggerEvent(document.getElementById('game'), 'click');
		}
		switch(ev){
            case 'btn_more':
                gradle.event_ext('show_more');
                break;
            case 'btn_privacy':
                gradle.event_ext('show_privacy');
                break;
            case 'btn_share':
                gradle.event_ext('show_share');
                break;
            case 'btn_profile':
                gradle.event_ext('show_profile');
                break;
            case 'btn_exit_game':
                gradle.event_ext('exit_game');
                break;
        }
		gradle.old_ev = ev;
		gradle.log(ev,msg);
		return true;
    },

    showInter: function(){
        if(!gradle.isMobile) return;
        gradle.log('jacob|show_inter');
    },
	
	score : 0,
    save_score(score, level){
        gradle.event_ext('save_score|'+score+'|'+level);
    },

	onVisibilityChanged : function(){
	    if (document.hidden || document.mozHidden || document.webkitHidden || document.msHidden){
			gradle.pause();
		}else{
			gradle.resume();
		}
	},

	currentInterval : 0,
	checkInterval: function(){
		return (++gradle.currentInterval==gradle.intervalAds) ? !(gradle.currentInterval=0) : !1;
	}
};

gradle.run();
