import { Game, Prop } from './types'

export const MOCK_GAMES: Game[] = [
  // NBA
  { id:'nba_lal_ind', rawId:'mock_id', sport:'nba', awayTeam:'LAL', homeTeam:'IND', awayTeamFull:'Los Angeles Lakers', homeTeamFull:'Indiana Pacers', commenceTime:new Date(Date.now()+3*3600000).toISOString(), awayML:-325, homeML:+265, homeWinProb:19, awayWinProb:81, status:'upcoming' },
  { id:'nba_okc_bos', rawId:'mock_id', sport:'nba', awayTeam:'OKC', homeTeam:'BOS', awayTeamFull:'Oklahoma City Thunder', homeTeamFull:'Boston Celtics', commenceTime:new Date(Date.now()+4*3600000).toISOString(), awayML:-125, homeML:+105, homeWinProb:46, awayWinProb:54, status:'upcoming' },
  { id:'nba_chi_phi', rawId:'mock_id', sport:'nba', awayTeam:'CHI', homeTeam:'PHI', awayTeamFull:'Chicago Bulls', homeTeamFull:'Philadelphia 76ers', commenceTime:new Date(Date.now()+3*3600000).toISOString(), awayML:+245, homeML:-295, homeWinProb:68, awayWinProb:32, status:'upcoming' },
  { id:'nba_mia_cle', rawId:'mock_id', sport:'nba', awayTeam:'MIA', homeTeam:'CLE', awayTeamFull:'Miami Heat', homeTeamFull:'Cleveland Cavaliers', commenceTime:new Date(Date.now()+4*3600000).toISOString(), awayML:+165, homeML:-195, homeWinProb:57, awayWinProb:43, status:'upcoming' },
  { id:'nba_sas_mem', rawId:'mock_id', sport:'nba', awayTeam:'SAS', homeTeam:'MEM', awayTeamFull:'San Antonio Spurs', homeTeamFull:'Memphis Grizzlies', commenceTime:new Date(Date.now()+5*3600000).toISOString(), awayML:-420, homeML:+330, homeWinProb:8, awayWinProb:92, status:'upcoming' },
  { id:'nba_dal_den', rawId:'mock_id', sport:'nba', awayTeam:'DAL', homeTeam:'DEN', awayTeamFull:'Dallas Mavericks', homeTeamFull:'Denver Nuggets', commenceTime:new Date(Date.now()+7*3600000).toISOString(), awayML:+360, homeML:-455, homeWinProb:85, awayWinProb:15, status:'upcoming' },
  { id:'nba_det_atl', rawId:'mock_id', sport:'nba', awayTeam:'ATL', homeTeam:'DET', awayTeamFull:'Atlanta Hawks', homeTeamFull:'Detroit Pistons', commenceTime:new Date(Date.now()+3*3600000).toISOString(), awayML:+155, homeML:-185, homeWinProb:59, awayWinProb:41, status:'upcoming' },
  { id:'nba_uta_was', rawId:'mock_id', sport:'nba', awayTeam:'WAS', homeTeam:'UTA', awayTeamFull:'Washington Wizards', homeTeamFull:'Utah Jazz', commenceTime:new Date(Date.now()+6*3600000).toISOString(), awayML:+205, homeML:-245, homeWinProb:62, awayWinProb:38, status:'upcoming' },
  // NFL
  { id:'nfl_kc_lac', rawId:'mock_id', sport:'nfl', awayTeam:'KC', homeTeam:'LAC', awayTeamFull:'Kansas City Chiefs', homeTeamFull:'Los Angeles Chargers', commenceTime:new Date(Date.now()+2*86400000).toISOString(), awayML:-220, homeML:+180, homeWinProb:32, awayWinProb:68, homeSpread:5.5, awaySpread:-5.5, total:49.5, status:'upcoming' },
  { id:'nfl_dal_phi', rawId:'mock_id', sport:'nfl', awayTeam:'DAL', homeTeam:'PHI', awayTeamFull:'Dallas Cowboys', homeTeamFull:'Philadelphia Eagles', commenceTime:new Date(Date.now()+2*86400000).toISOString(), awayML:+155, homeML:-185, homeWinProb:60, awayWinProb:40, homeSpread:-4.0, awaySpread:4.0, total:47.5, status:'upcoming' },
  { id:'nfl_sf_sea', rawId:'mock_id', sport:'nfl', awayTeam:'SF', homeTeam:'SEA', awayTeamFull:'San Francisco 49ers', homeTeamFull:'Seattle Seahawks', commenceTime:new Date(Date.now()+3*86400000).toISOString(), awayML:-160, homeML:+135, homeWinProb:39, awayWinProb:61, homeSpread:3.5, awaySpread:-3.5, total:46.0, status:'upcoming' },
  { id:'nfl_buf_ne', rawId:'mock_id', sport:'nfl', awayTeam:'BUF', homeTeam:'NE', awayTeamFull:'Buffalo Bills', homeTeamFull:'New England Patriots', commenceTime:new Date(Date.now()+3*86400000).toISOString(), awayML:-380, homeML:+305, homeWinProb:22, awayWinProb:78, homeSpread:8.5, awaySpread:-8.5, total:43.5, status:'upcoming' },
  // NHL
  { id:'nhl_tor_bos', rawId:'mock_id', sport:'nhl', awayTeam:'TOR', homeTeam:'BOS', awayTeamFull:'Toronto Maple Leafs', homeTeamFull:'Boston Bruins', commenceTime:new Date(Date.now()+4*3600000).toISOString(), awayML:+130, homeML:-155, homeWinProb:56, awayWinProb:44, status:'upcoming' },
  { id:'nhl_edm_van', rawId:'mock_id', sport:'nhl', awayTeam:'EDM', homeTeam:'VAN', awayTeamFull:'Edmonton Oilers', homeTeamFull:'Vancouver Canucks', commenceTime:new Date(Date.now()+5*3600000).toISOString(), awayML:-120, homeML:+100, homeWinProb:46, awayWinProb:54, status:'upcoming' },
  { id:'nhl_nyr_pit', rawId:'mock_id', sport:'nhl', awayTeam:'NYR', homeTeam:'PIT', awayTeamFull:'New York Rangers', homeTeamFull:'Pittsburgh Penguins', commenceTime:new Date(Date.now()+4*3600000).toISOString(), awayML:-180, homeML:+150, homeWinProb:36, awayWinProb:64, status:'upcoming' },
  { id:'nhl_fla_tb', rawId:'mock_id', sport:'nhl', awayTeam:'FLA', homeTeam:'TB', awayTeamFull:'Florida Panthers', homeTeamFull:'Tampa Bay Lightning', commenceTime:new Date(Date.now()+5*3600000).toISOString(), awayML:-110, homeML:-110, homeWinProb:50, awayWinProb:50, status:'upcoming' },
]

export const MOCK_PROPS: Prop[] = [
  // NBA Points
  { id:'p_sga_pts', eventId:'nba_okc_bos', gameLabel:'OKC @ BOS', player:'Shai Gilgeous-Alexander', market:'player_points', marketLabel:'Points', line:31.5, overOdds:-115, underOdds:-105, overProb:0.52, underProb:0.48 },
  { id:'p_tatum_pts', eventId:'nba_okc_bos', gameLabel:'OKC @ BOS', player:'Jayson Tatum', market:'player_points', marketLabel:'Points', line:27.5, overOdds:-110, underOdds:-110, overProb:0.50, underProb:0.50 },
  { id:'p_jokic_pts', eventId:'nba_dal_den', gameLabel:'DAL @ DEN', player:'Nikola Jokic', market:'player_points', marketLabel:'Points', line:27.5, overOdds:-115, underOdds:-105, overProb:0.55, underProb:0.45 },
  { id:'p_luka_pts', eventId:'nba_dal_den', gameLabel:'DAL @ DEN', player:'Luka Doncic', market:'player_points', marketLabel:'Points', line:28.5, overOdds:-110, underOdds:-110, overProb:0.50, underProb:0.50 },
  { id:'p_wemby_pts', eventId:'nba_sas_mem', gameLabel:'SAS @ MEM', player:'Victor Wembanyama', market:'player_points', marketLabel:'Points', line:25.5, overOdds:-115, underOdds:-105, overProb:0.53, underProb:0.47 },
  { id:'p_embiid_pts', eventId:'nba_chi_phi', gameLabel:'CHI @ PHI', player:'Joel Embiid', market:'player_points', marketLabel:'Points', line:28.5, overOdds:-110, underOdds:-110, overProb:0.50, underProb:0.50 },
  { id:'p_lebron_pts', eventId:'nba_lal_ind', gameLabel:'LAL @ IND', player:'LeBron James', market:'player_points', marketLabel:'Points', line:22.5, overOdds:-130, underOdds:+110, overProb:0.58, underProb:0.42 },
  { id:'p_edwards_pts', eventId:'nba_mia_cle', gameLabel:'HOU @ MIN', player:'Anthony Edwards', market:'player_points', marketLabel:'Points', line:26.5, overOdds:-115, underOdds:-105, overProb:0.52, underProb:0.48 },
  // NBA Rebounds
  { id:'p_jokic_reb', eventId:'nba_dal_den', gameLabel:'DAL @ DEN', player:'Nikola Jokic', market:'player_rebounds', marketLabel:'Rebounds', line:12.5, overOdds:-110, underOdds:-110, overProb:0.50, underProb:0.50 },
  { id:'p_wemby_reb', eventId:'nba_sas_mem', gameLabel:'SAS @ MEM', player:'Victor Wembanyama', market:'player_rebounds', marketLabel:'Rebounds', line:10.5, overOdds:-120, underOdds:+100, overProb:0.54, underProb:0.46 },
  { id:'p_ad_reb', eventId:'nba_lal_ind', gameLabel:'LAL @ IND', player:'Anthony Davis', market:'player_rebounds', marketLabel:'Rebounds', line:12.5, overOdds:-110, underOdds:-110, overProb:0.50, underProb:0.50 },
  { id:'p_holmgren_reb', eventId:'nba_okc_bos', gameLabel:'OKC @ BOS', player:'Chet Holmgren', market:'player_rebounds', marketLabel:'Rebounds', line:8.5, overOdds:-120, underOdds:+100, overProb:0.54, underProb:0.46 },
  { id:'p_gobert_reb', eventId:'nba_mia_cle', gameLabel:'HOU @ MIN', player:'Rudy Gobert', market:'player_rebounds', marketLabel:'Rebounds', line:12.5, overOdds:-120, underOdds:+100, overProb:0.55, underProb:0.45 },
  // NBA Assists
  { id:'p_jokic_ast', eventId:'nba_dal_den', gameLabel:'DAL @ DEN', player:'Nikola Jokic', market:'player_assists', marketLabel:'Assists', line:9.5, overOdds:-110, underOdds:-110, overProb:0.51, underProb:0.49 },
  { id:'p_haliburton_ast', eventId:'nba_lal_ind', gameLabel:'LAL @ IND', player:'Tyrese Haliburton', market:'player_assists', marketLabel:'Assists', line:8.5, overOdds:-120, underOdds:+100, overProb:0.55, underProb:0.45 },
  { id:'p_trae_ast', eventId:'nba_det_atl', gameLabel:'ATL @ DET', player:'Trae Young', market:'player_assists', marketLabel:'Assists', line:10.5, overOdds:+100, underOdds:-120, overProb:0.46, underProb:0.54 },
  // NBA Threes
  { id:'p_sga_3', eventId:'nba_okc_bos', gameLabel:'OKC @ BOS', player:'Shai Gilgeous-Alexander', market:'player_threes', marketLabel:'3-Pointers', line:2.5, overOdds:+115, underOdds:-135, overProb:0.44, underProb:0.56 },
  { id:'p_tatum_3', eventId:'nba_okc_bos', gameLabel:'OKC @ BOS', player:'Jayson Tatum', market:'player_threes', marketLabel:'3-Pointers', line:2.5, overOdds:-110, underOdds:-110, overProb:0.50, underProb:0.50 },
  { id:'p_luka_3', eventId:'nba_dal_den', gameLabel:'DAL @ DEN', player:'Luka Doncic', market:'player_threes', marketLabel:'3-Pointers', line:2.5, overOdds:-115, underOdds:-105, overProb:0.52, underProb:0.48 },
  // NBA Steals/Blocks
  { id:'p_wemby_blk', eventId:'nba_sas_mem', gameLabel:'SAS @ MEM', player:'Victor Wembanyama', market:'player_blocks', marketLabel:'Blocks', line:2.5, overOdds:+110, underOdds:-130, overProb:0.46, underProb:0.54 },
  { id:'p_jokic_blk', eventId:'nba_dal_den', gameLabel:'DAL @ DEN', player:'Nikola Jokic', market:'player_blocks', marketLabel:'Blocks', line:0.5, overOdds:-165, underOdds:+140, overProb:0.64, underProb:0.36 },
  // NFL Passing yards
  { id:'p_mahomes_yds', eventId:'nfl_kc_lac', gameLabel:'KC @ LAC', player:'Patrick Mahomes', market:'player_pass_yds', marketLabel:'Pass Yards', line:278.5, overOdds:-115, underOdds:-105, overProb:0.52, underProb:0.48 },
  { id:'p_herbert_yds', eventId:'nfl_kc_lac', gameLabel:'KC @ LAC', player:'Justin Herbert', market:'player_pass_yds', marketLabel:'Pass Yards', line:252.5, overOdds:-110, underOdds:-110, overProb:0.50, underProb:0.50 },
  { id:'p_prescott_yds', eventId:'nfl_dal_phi', gameLabel:'DAL @ PHI', player:'Dak Prescott', market:'player_pass_yds', marketLabel:'Pass Yards', line:248.5, overOdds:-115, underOdds:-105, overProb:0.52, underProb:0.48 },
  // NFL Receiving yards
  { id:'p_kelce_rec', eventId:'nfl_kc_lac', gameLabel:'KC @ LAC', player:'Travis Kelce', market:'player_reception_yds', marketLabel:'Rec. Yards', line:62.5, overOdds:-115, underOdds:-105, overProb:0.52, underProb:0.48 },
  { id:'p_diggs_rec', eventId:'nfl_buf_ne', gameLabel:'BUF @ NE', player:'Stefon Diggs', market:'player_reception_yds', marketLabel:'Rec. Yards', line:72.5, overOdds:-110, underOdds:-110, overProb:0.50, underProb:0.50 },
  // NFL Rush yards
  { id:'p_henry_rush', eventId:'nfl_dal_phi', gameLabel:'DAL @ PHI', player:'Derrick Henry', market:'player_rush_yds', marketLabel:'Rush Yards', line:84.5, overOdds:-115, underOdds:-105, overProb:0.52, underProb:0.48 },
  // NFL TDs
  { id:'p_mahomes_td', eventId:'nfl_kc_lac', gameLabel:'KC @ LAC', player:'Patrick Mahomes', market:'player_pass_tds', marketLabel:'Pass TDs', line:1.5, overOdds:-155, underOdds:+130, overProb:0.62, underProb:0.38 },
  // NHL Goals / Assists / Shots
  { id:'p_mcdavid_pts', eventId:'nhl_edm_van', gameLabel:'EDM @ VAN', player:'Connor McDavid', market:'player_points', marketLabel:'Points', line:0.5, overOdds:-230, underOdds:+190, overProb:0.70, underProb:0.30 },
  { id:'p_matthews_goals', eventId:'nhl_tor_bos', gameLabel:'TOR @ BOS', player:'Auston Matthews', market:'player_goals', marketLabel:'Goals', line:0.5, overOdds:+145, underOdds:-175, overProb:0.37, underProb:0.63 },
  { id:'p_pasta_pts', eventId:'nhl_tor_bos', gameLabel:'TOR @ BOS', player:'David Pastrnak', market:'player_points', marketLabel:'Points', line:0.5, overOdds:-185, underOdds:+155, overProb:0.65, underProb:0.35 },
  { id:'p_draisaitl_pts', eventId:'nhl_edm_van', gameLabel:'EDM @ VAN', player:'Leon Draisaitl', market:'player_points', marketLabel:'Points', line:0.5, overOdds:-200, underOdds:+165, overProb:0.67, underProb:0.33 },
  { id:'p_ovechkin_shots', eventId:'nhl_nyr_pit', gameLabel:'NYR @ PIT', player:'Alex Ovechkin', market:'player_shots_on_goal', marketLabel:'Shots on Goal', line:2.5, overOdds:-130, underOdds:+110, overProb:0.57, underProb:0.43 },
  { id:'p_crosby_pts', eventId:'nhl_nyr_pit', gameLabel:'NYR @ PIT', player:'Sidney Crosby', market:'player_points', marketLabel:'Points', line:0.5, overOdds:-175, underOdds:+145, overProb:0.64, underProb:0.36 },
]
